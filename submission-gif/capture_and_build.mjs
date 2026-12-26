import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const { PNG } = require('pngjs');
const { GIFEncoder, quantize, applyPalette } = require('gifenc');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const APP_URL = 'http://localhost:5181/';
const ROOT_DIR = path.resolve(__dirname, '..');
const FRAMES_DIR = path.join(__dirname, 'frames');
const CHROME_PROF = path.join(__dirname, 'chrome-cdp-prof');
const OUT_GIF = path.join(ROOT_DIR, 'submission-wireframes', '06-progress-loop-demo.gif');

const WIDTH = 1200;
const APP_HEIGHT = 716;
const BAR_HEIGHT = 44;
const TOTAL_HEIGHT = APP_HEIGHT + BAR_HEIGHT; // 760

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
  }
  async connect() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async evalJS(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error('Eval error: ' + JSON.stringify(res.exceptionDetails));
    }
    return res.result?.value;
  }
  async captureAppBase64() {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    return data;
  }
  async captureFullPng(filename) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    const filePath = path.join(FRAMES_DIR, filename);
    fs.writeFileSync(filePath, Buffer.from(data, 'base64'));
    return filePath;
  }
  close() {
    this.ws.close();
  }
}

async function waitForNoToast(cdp) {
  for (let i = 0; i < 45; i++) {
    const hasToast = await cdp.evalJS(`Boolean(document.querySelector('[role="status"]'))`);
    if (!hasToast) return;
    await sleep(120);
  }
}

async function setInputValue(cdp, selector, value) {
  await cdp.evalJS(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) throw new Error('Missing element: ' + ${JSON.stringify(selector)});
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
    setter.call(el, ${JSON.stringify(value)});
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
}

async function clickByText(cdp, selector, textMatch) {
  for (let i = 0; i < 25; i++) {
    const clicked = await cdp.evalJS(`(() => {
      const els = [...document.querySelectorAll(${JSON.stringify(selector)})];
      const target = els.find(e => e.textContent && e.textContent.includes(${JSON.stringify(textMatch)}));
      if (!target) return false;
      target.click();
      return true;
    })()`);
    if (clicked) return;
    await sleep(200);
  }
  throw new Error(`Could not find ${selector} containing "${textMatch}"`);
}

async function captureScene(cdp, rawCaptures, filename, stepLabel, captionText, delayMs) {
  await waitForNoToast(cdp);
  await sleep(150);
  const appBase64 = await cdp.captureAppBase64();
  rawCaptures.push({ filename, appBase64, stepLabel, captionText, delayMs });
}

async function main() {
  fs.mkdirSync(FRAMES_DIR, { recursive: true });
  fs.mkdirSync(CHROME_PROF, { recursive: true });

  const chrome = spawn(
    CHROME_PATH,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--remote-debugging-port=9233',
      `--user-data-dir=${CHROME_PROF}`,
      `--window-size=${WIDTH},${APP_HEIGHT}`,
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  try {
    let wsUrl = null;
    for (let i = 0; i < 30; i++) {
      try {
        const res = await fetch('http://127.0.0.1:9233/json/list');
        const list = await res.json();
        const page = list.find((t) => t.type === 'page');
        if (page?.webSocketDebuggerUrl) {
          wsUrl = page.webSocketDebuggerUrl;
          break;
        }
      } catch {
        // wait
      }
      await sleep(300);
    }
    if (!wsUrl) throw new Error('Failed to connect to headless Chrome CDP');

    const cdp = new CDPClient(wsUrl);
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: WIDTH,
      height: APP_HEIGHT,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const rawCaptures = [];

    // Load app cleanly
    await cdp.send('Page.navigate', { url: APP_URL });
    await sleep(1600);
    await cdp.evalJS(`localStorage.clear(); location.reload();`);
    await sleep(1500);

    // Enter Home Feed from Onboarding (wait for "Interests & profile saved" toast to vanish!)
    await clickByText(cdp, 'button', 'Save & Open Home Feed');
    await sleep(500);

    // SCENE 1: Community Feed
    await captureScene(
      cdp,
      rawCaptures,
      's1_a.png',
      '01 · COMMUNITY FEED',
      'Discover works in progress & open feedback requests',
      1500
    );

    await clickByText(cdp, 'button', 'Open Feedback');
    await sleep(400);
    await captureScene(
      cdp,
      rawCaptures,
      's1_b.png',
      '01 · OPEN FEEDBACK',
      'Filter directly to projects requesting peer critique',
      1500
    );

    // SCENE 2: Project Progress (open E-Ink Weather)
    await clickByText(cdp, 'button', 'All Updates');
    await sleep(250);
    await clickByText(cdp, 'button', 'Progress Timeline (3 versions)');
    await sleep(550);
    await captureScene(
      cdp,
      rawCaptures,
      's2_a.png',
      '02 · PROJECT PROGRESS',
      'Track every version along the 6-step Progress Loop',
      1600
    );

    await cdp.evalJS(`window.scrollTo({ top: 380, behavior: 'instant' });`);
    await sleep(300);
    await captureScene(
      cdp,
      rawCaptures,
      's2_b.png',
      '02 · PROJECT PROGRESS',
      'See what changed, what was learned, and open review requests',
      1400
    );

    // SCENE 3: Publish Update
    await cdp.evalJS(`window.scrollTo({ top: 0, behavior: 'instant' });`);
    await clickByText(cdp, 'header button', 'Publish Update');
    await sleep(450);
    await setInputValue(
      cdp,
      'input[placeholder*="adaptive pressure wake"]',
      'Optical kerning check for italic-roman pairs'
    );
    await setInputValue(
      cdp,
      'textarea[placeholder*="Describe what works"]',
      'Adjusted right sidebearing on italic "f" by +15upm and tested 14px paragraph proofs.'
    );
    await setInputValue(
      cdp,
      'textarea[placeholder*="offline barcode"]',
      'Does the +15upm spacing keep inline italics readable inside dense code docs?'
    );
    await sleep(300);
    await captureScene(
      cdp,
      rawCaptures,
      's3_a.png',
      '03 · PUBLISH UPDATE',
      'Share a milestone and ask a focused review question',
      1500
    );

    await cdp.evalJS(`window.scrollTo({ top: 480, behavior: 'instant' });`);
    await sleep(300);
    await captureScene(
      cdp,
      rawCaptures,
      's3_b.png',
      '03 · PUBLISH UPDATE',
      'Add focus tags and constraints alongside a live card preview',
      1300
    );

    // SCENE 4: Structured Feedback & Statuses (on E-Ink Weather)
    await clickByText(cdp, 'header nav button', 'Project Progress');
    await sleep(450);
    await cdp.evalJS(`(() => {
      const sel = document.querySelector('select[aria-label="Switch project"]');
      if (sel) {
        sel.value = 'proj-eink-weather';
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      }
    })()`);
    await sleep(400);
    await cdp.evalJS(`(() => {
      const el = document.getElementById('milestone-ms-eink-2');
      if (el) el.scrollIntoView({ behavior: 'instant', block: 'center' });
    })()`);
    await sleep(400);
    await captureScene(
      cdp,
      rawCaptures,
      's4_a.png',
      '04 · STRUCTURED FEEDBACK',
      'Track Open, Addressed, and Not Adopted peer responses',
      2200
    );

    // SCENE 5: Publish Revision & Link Feedback
    await cdp.evalJS(`window.scrollTo({ top: 0, behavior: 'instant' });`);
    await sleep(250);
    await clickByText(cdp, 'button', 'Publish Revision / Update');
    await sleep(450);
    await clickByText(cdp, 'button', 'Revised Version');
    await sleep(350);
    await setInputValue(
      cdp,
      'input[placeholder*="adaptive pressure wake"]',
      'Solid 6x6px barometric trend arrowhead'
    );
    await setInputValue(
      cdp,
      'textarea[placeholder*="Describe what works"]',
      'Replaced the 1px stroked trend arrow with a solid 6x6px e-ink triangle for 1.5m legibility.'
    );
    await setInputValue(
      cdp,
      'input[placeholder*="Change #1"]',
      'Replaced 1px stroke with solid 6x6px arrowhead'
    );
    await setInputValue(
      cdp,
      'textarea[placeholder*="assumption changed"]',
      'High-contrast solid primitives read far better than thin strokes on 1-bit e-ink.'
    );
    await sleep(250);
    await cdp.evalJS(`window.scrollTo({ top: 460, behavior: 'instant' });`);
    await sleep(300);
    await clickByText(cdp, 'button', 'Elena Vance');
    await sleep(300);
    await captureScene(
      cdp,
      rawCaptures,
      's5_a.png',
      '05 · PUBLISH REVISION',
      'Link the peer feedback that directly shaped this revision',
      2000
    );

    // Submit the revision and wait for toast to disappear before Before/After capture
    await cdp.evalJS(`window.scrollTo({ top: 1200, behavior: 'instant' });`);
    await sleep(200);
    await clickByText(cdp, 'button[type="submit"]', 'Publish Milestone');
    await sleep(500);

    // SCENE 6: Before / After Revision Comparison + Traceability
    await cdp.evalJS(`window.scrollTo({ top: 360, behavior: 'instant' });`);
    await sleep(350);
    await captureScene(
      cdp,
      rawCaptures,
      's6_a.png',
      '06 · BEFORE / AFTER',
      'Compare versions with linked feedback & learning notes',
      2400
    );

    // Composite each scene into a clean 1200x760 frame with dedicated 44px bottom caption safe-area
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: WIDTH,
      height: TOTAL_HEIGHT,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const storyboard = [];
    for (const cap of rawCaptures) {
      await cdp.evalJS(`(async () => {
        document.body.style.margin = '0';
        document.body.style.padding = '0';
        document.body.style.overflow = 'hidden';
        document.body.innerHTML = \`
          <div style="width:${WIDTH}px;height:${TOTAL_HEIGHT}px;display:flex;flex-direction:column;background:#202A31;">
            <img id="__cap_img" src="data:image/png;base64,${cap.appBase64}" style="width:${WIDTH}px;height:${APP_HEIGHT}px;display:block;" />
            <div style="height:${BAR_HEIGHT}px;padding:0 20px;display:flex;align-items:center;justify-content:space-between;background:#202A31;border-top:1px solid #354149;color:#F7F6F2;font-family:Inter,sans-serif;">
              <div style="display:flex;align-items:center;gap:12px;">
                <span style="font-family:'JetBrains Mono',monospace;font-size:10.5px;font-weight:600;background:#167C75;color:#fff;padding:3px 8px;border-radius:5px;letter-spacing:0.06em;">${cap.stepLabel}</span>
                <span style="font-size:13px;font-weight:500;">${cap.captionText}</span>
              </div>
              <span style="font-family:'JetBrains Mono',monospace;font-size:10.5px;color:#A6B1B5;">Project Network · Progress Loop</span>
            </div>
          </div>
        \`;
        const img = document.getElementById('__cap_img');
        if (img && img.decode) await img.decode();
      })()`);
      await sleep(80);
      storyboard.push({
        file: await cdp.captureFullPng(cap.filename),
        delayMs: cap.delayMs,
      });
    }

    // CLOSING FRAME (1200x760)
    await cdp.evalJS(`(() => {
      document.body.innerHTML = \`
        <div style="width:${WIDTH}px;height:${TOTAL_HEIGHT}px;background:#F7F6F2;color:#202A31;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:48px;font-family:Inter,sans-serif;">
          <div style="font-family:'JetBrains Mono',monospace;font-size:12px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;color:#167C75;">Project Network · Progress Loop</div>
          <h1 style="font-family:'Newsreader',Georgia,serif;font-size:48px;font-weight:500;margin-top:14px;max-width:760px;line-height:1.15;">A federated home for projects in progress.</h1>
          <div style="display:flex;gap:10px;margin-top:28px;font-family:'JetBrains Mono',monospace;font-size:12px;">
            <span style="padding:6px 12px;border:1px solid #E5E2DA;background:#fff;border-radius:8px;">01 Create</span>
            <span style="padding:6px 12px;border:1px solid #E5E2DA;background:#fff;border-radius:8px;">02 Share</span>
            <span style="padding:6px 12px;border:1px solid rgba(217,155,80,0.45);background:#FDF6EC;color:#8C5A1B;border-radius:8px;">03 Request Feedback</span>
            <span style="padding:6px 12px;border:1px solid #E5E2DA;background:#fff;border-radius:8px;">04 Contribute</span>
            <span style="padding:6px 12px;border:1px solid rgba(22,124,117,0.3);background:#DCEFEA;color:#11625C;border-radius:8px;">05 Revise</span>
            <span style="padding:6px 12px;border:1px solid rgba(22,124,117,0.3);background:#DCEFEA;color:#11625C;border-radius:8px;">06 Reflect</span>
          </div>
          <div style="margin-top:34px;font-size:12.5px;color:#52606A;">Frontend prototype preview · Local sample data (no live backend or ActivityPub yet)</div>
        </div>
      \`;
    })()`);
    await sleep(200);
    storyboard.push({
      file: await cdp.captureFullPng('s7_closing.png'),
      delayMs: 2400,
    });

    cdp.close();

    // Encode GIF
    const gif = GIFEncoder();
    for (let i = 0; i < storyboard.length; i++) {
      const { file, delayMs } = storyboard[i];
      const buf = fs.readFileSync(file);
      const png = PNG.sync.read(buf);
      const palette = quantize(png.data, 256);
      const index = applyPalette(png.data, palette);
      gif.writeFrame(index, png.width, png.height, {
        palette,
        delay: delayMs,
        repeat: i === 0 ? 0 : undefined,
      });
    }
    gif.finish();
    fs.writeFileSync(OUT_GIF, Buffer.from(gif.bytes()));

    const totalMs = storyboard.reduce((s, f) => s + f.delayMs, 0);
    const sizeBytes = fs.statSync(OUT_GIF).size;
    console.log(
      JSON.stringify({
        outGif: OUT_GIF,
        frames: storyboard.length,
        width: WIDTH,
        height: TOTAL_HEIGHT,
        durationSeconds: +(totalMs / 1000).toFixed(2),
        sizeBytes,
        sizeMB: +(sizeBytes / (1024 * 1024)).toFixed(2),
      })
    );
  } finally {
    chrome.kill('SIGKILL');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
