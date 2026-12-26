import type {
  AIProviderId,
  AIProviderSpec,
  AITransport,
  AITransportRequest,
  AITransportResponse,
} from './types';

export const PROVIDER_CATALOG: Record<AIProviderId, AIProviderSpec> = {
  demo: {
    id: 'demo',
    name: 'Demo Mode (Simulated)',
    description:
      'Works immediately with zero API key. Produces clearly labeled simulated responses for brainstorming, feedback summaries, and milestone drafts.',
    requiresKey: false,
    browserDirectSupported: 'simulated',
    securityNotice: 'Local deterministic simulation only — not connected to any real AI model.',
    models: [
      { id: 'demo-companion-v1', label: 'Simulated Companion v1', note: 'No key required' },
    ],
  },
  gemini: {
    id: 'gemini',
    name: 'Google Gemini (BYOK)',
    description:
      'Connect your own Google Gemini key. Production deployments should use a backend proxy; experimental direct-browser mode is opt-in only.',
    requiresKey: true,
    browserDirectSupported: 'experimental-opt-in',
    securityNotice:
      'Warning: Direct browser BYOK is experimental and unsafe for production. In-memory keys can still be exposed via browser memory, extensions, or XSS.',
    models: [
      { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash', note: 'Fast & concise' },
      { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro', note: 'Deeper reasoning' },
    ],
  },
  openai: {
    id: 'openai',
    name: 'OpenAI (BYOK · Backend Required)',
    description:
      'Bring your own OpenAI API key via a server-side proxy. Direct browser calls to OpenAI are intentionally disabled in this frontend-only prototype.',
    requiresKey: true,
    browserDirectSupported: 'backend-only',
    securityNotice:
      'OpenAI keys must not be used directly from browser code. Requires a backend proxy transport.',
    models: [
      { id: 'gpt-4o-mini', label: 'GPT-4o mini', note: 'Backend proxy required' },
      { id: 'gpt-4.1', label: 'GPT-4.1', note: 'Backend proxy required' },
    ],
  },
  anthropic: {
    id: 'anthropic',
    name: 'Anthropic Claude (BYOK · Backend Required)',
    description:
      'Bring your own Anthropic API key via a server-side proxy. Direct browser calls to Anthropic are intentionally disabled in this frontend-only prototype.',
    requiresKey: true,
    browserDirectSupported: 'backend-only',
    securityNotice:
      'Anthropic keys must not be used directly from browser code. Requires a backend proxy transport.',
    models: [
      { id: 'claude-3-5-haiku-latest', label: 'Claude 3.5 Haiku', note: 'Backend proxy required' },
      { id: 'claude-sonnet-4-20250514', label: 'Claude Sonnet 4', note: 'Backend proxy required' },
    ],
  },
};

function generateSimulatedResponse(req: AITransportRequest): string {
  const q = req.userPrompt.trim();
  const lower = q.toLowerCase();

  if (req.mode === 'project' && req.projectContextText) {
    const titleMatch = /Project Title:\s*(.+)/.exec(req.projectContextText);
    const verMatch = /Current Version:\s*([^\s|]+)/.exec(req.projectContextText);
    const title = titleMatch?.[1] || 'the selected project';
    const ver = verMatch?.[1] || 'current version';
    const hasFeedback = req.projectContextText.includes('Peer Feedback:');
    const hasRevisions = req.projectContextText.includes('Revisions & Learning Notes:');

    if (lower.includes('summar') || lower.includes('feedback')) {
      return [
        `[Simulated Demo — Project Context: ${title} (${ver})]`,
        hasFeedback
          ? '• Based on the shared peer feedback, focus your next check on open critique items that have not yet been marked Addressed or Not adopted.'
          : '• No peer feedback was included in the shared context yet. Consider posting a focused review question with clear constraints.',
        '• Suggested next step: Draft a concise milestone update summarizing what you tested and link any feedback items that influenced your decision.',
      ].join('\n');
    }

    if (lower.includes('draft') || lower.includes('update') || lower.includes('milestone')) {
      return [
        `[Simulated Demo — Draft Helper for ${title}]`,
        `Suggested next milestone (${ver} → next):`,
        '1. Headline: State the concrete change or test you ran.',
        '2. Notes: Capture one assumption that held up and one constraint you hit.',
        hasRevisions
          ? '3. Learning note: Contrast what you expected before peer feedback with what actually worked.'
          : '3. Review question: Ask one specific trade-off question with measurable constraints.',
      ].join('\n');
    }

    return [
      `[Simulated Demo — Project Chat for ${title} (${ver})]`,
      `You asked: "${q}"`,
      '• Try breaking this into a testable milestone you can share for peer critique.',
      '• Remember: This is a simulated demo response—switch to a connected backend or opt-in experimental provider for real model output.',
    ].join('\n');
  }

  // General Chat (strictly zero project context)
  if (lower.includes('question') || lower.includes('feedback')) {
    return [
      '[Simulated Demo — General Chat]',
      'A strong feedback question on a work-in-progress has three parts:',
      '1. What specifically you want reviewed (e.g., layout legibility, power trade-off, API ergonomics).',
      '2. What kind of feedback helps right now (critique vs. alternatives).',
      '3. Real constraints peers should respect (budget, screen size, offline requirement).',
    ].join('\n');
  }

  return [
    '[Simulated Demo — General Chat]',
    `Here is a structured way to approach "${q}":`,
    '• Define the smallest testable step you can complete in one session.',
    '• Document what you tried and what surprised you.',
    '• Ask one specific question before investing in polish.',
    '(Note: This response was generated locally by Demo Mode, not a real AI model.)',
  ].join('\n');
}

/**
 * Frontend prototype transport.
 * To move BYOK behind a secure server later, replace this implementation with
 * calls to your backend `/api/ai/test` and `/api/ai/chat` endpoints.
 */
export const prototypeAITransport: AITransport = {
  async testConnection({ providerId, modelId, apiKey, allowExperimentalBrowserDirect }) {
    if (providerId === 'demo') {
      return {
        ok: true,
        status: 'connected',
        message: 'Demo Mode ready (local simulation, no API key required).',
      };
    }

    if (providerId === 'openai' || providerId === 'anthropic') {
      return {
        ok: false,
        status: 'backend-required',
        message: `${PROVIDER_CATALOG[providerId].name} requires a server-side backend proxy. Direct browser calls are disabled for security.`,
      };
    }

    // Gemini experimental opt-in only
    if (!allowExperimentalBrowserDirect) {
      return {
        ok: false,
        status: 'backend-required',
        message:
          'Direct browser calls are off by default. Enable the experimental opt-in checkbox (unsafe for production) or connect a backend proxy.',
      };
    }

    const trimmedKey = (apiKey || '').trim();
    if (!trimmedKey) {
      return {
        ok: false,
        status: 'error',
        message: 'Enter a Google Gemini API key in memory to test the experimental connection.',
      };
    }

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}`,
        {
          method: 'GET',
          headers: {
            'x-goog-api-key': trimmedKey,
          },
        }
      );

      if (!res.ok) {
        return {
          ok: false,
          status: 'error',
          message: `Gemini returned HTTP ${res.status}. Verify your key and selected model.`,
        };
      }

      return {
        ok: true,
        status: 'connected',
        message: `Experimental browser connection succeeded for ${modelId}.`,
      };
    } catch {
      return {
        ok: false,
        status: 'error',
        message: 'Network or CORS error while reaching Gemini API from the browser.',
      };
    }
  },

  async sendMessage(request: AITransportRequest): Promise<AITransportResponse> {
    if (request.providerId === 'demo') {
      return {
        content: generateSimulatedResponse(request),
        isSimulated: true,
      };
    }

    if (request.providerId === 'openai' || request.providerId === 'anthropic') {
      throw new Error(
        `${PROVIDER_CATALOG[request.providerId].name} cannot be called directly from the browser. Switch to Demo Mode or configure a backend proxy.`
      );
    }

    // Gemini experimental direct-browser opt-in
    if (!request.allowExperimentalBrowserDirect) {
      throw new Error(
        'Experimental direct-browser Gemini access is disabled by default. Opt in explicitly under Provider Settings or use Demo Mode.'
      );
    }

    const trimmedKey = (request.apiKey || '').trim();
    if (!trimmedKey) {
      throw new Error('Missing Gemini API key. Enter a session key or switch to Demo Mode.');
    }

    const fullSystem = [
      request.systemInstruction,
      request.mode === 'project' && request.projectContextText
        ? `\nApproved Project Context (read-only):\n${request.projectContextText}`
        : '\nMode: General Chat (no project context shared).',
    ].join('\n');

    const contents = [
      ...request.history
        .filter((m) => m.role !== 'system-notice')
        .map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        })),
      { role: 'user', parts: [{ text: request.userPrompt }] },
    ];

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        request.modelId
      )}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': trimmedKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: fullSystem }] },
          contents,
        }),
      }
    );

    if (!res.ok) {
      throw new Error(`Gemini API request failed (HTTP ${res.status}).`);
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text) {
      throw new Error('Gemini returned an empty response.');
    }

    return {
      content: text,
      isSimulated: false,
    };
  },
};
