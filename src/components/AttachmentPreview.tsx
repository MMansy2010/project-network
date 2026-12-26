import React from 'react';
import { Code2, ExternalLink, FileText, Image as ImageIcon } from 'lucide-react';
import type { Attachment } from '../types';

interface AttachmentPreviewProps {
  attachment: Attachment;
  compact?: boolean;
}

const VisualArtifact: React.FC<{ variant?: Attachment['visualVariant']; title: string }> = ({
  variant,
  title,
}) => {
  if (variant === 'eink') {
    return (
      <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] p-4 sm:p-5">
        <div className="mx-auto max-w-md rounded-md border-[3px] border-[#202A31] bg-[#F4F3EE] p-4 text-[#202A31]">
          <div className="flex items-center justify-between border-b border-[#D8D3C8] pb-2">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#52606A]">
              1018 hPa · RISING
            </span>
            <span className="font-mono text-[11px] text-[#52606A]">BATT 94% · 7.2MO</span>
          </div>
          <div className="mt-3 flex items-end justify-between gap-4">
            <div>
              <div className="font-serif text-2xl font-medium text-[#202A31]">High Tide</div>
              <div className="font-mono text-xs text-[#52606A]">14:42 · +2.4m</div>
            </div>
            <svg viewBox="0 0 180 48" className="h-12 w-40 text-[#202A31]" fill="none">
              <path
                d="M4 38 C 28 38, 40 10, 68 10 C 96 10, 110 40, 138 40 C 156 40, 166 20, 176 16"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <circle cx="68" cy="10" r="3.5" fill="#167C75" />
              <line x1="0" y1="44" x2="180" y2="44" stroke="#D8D3C8" strokeWidth="1" strokeDasharray="3 3" />
            </svg>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'typeface') {
    return (
      <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="border-l-2 border-[var(--border-strong)] pl-3.5">
            <div className="mb-1.5 font-mono text-[10px] uppercase tracking-widest text-[var(--text-subtle)]">
              Roman · 14px @ 96 DPI
            </div>
            <p className="font-serif text-lg leading-relaxed text-[var(--text-primary)]">
              minimum optical contrast for long-form reading
            </p>
          </div>
          <div className="border-l-2 border-[var(--teal-primary)] pl-3.5">
            <div className="mb-1.5 font-mono text-[10px] uppercase tracking-widest text-[var(--teal-primary)]">
              True Italic · 9° Slant
            </div>
            <p className="font-serif text-lg italic leading-relaxed text-[var(--text-primary)]">
              calligraphic entry strokes &amp; firm terminals
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'architecture') {
    return (
      <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] p-4">
        <div className="flex flex-col items-center justify-between gap-2.5 sm:flex-row">
          <div className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-center sm:w-auto">
            <div className="font-mono text-[11px] font-medium text-[var(--text-primary)]">reviews.jsonl</div>
            <div className="text-[11px] text-[var(--text-muted)]">Append-only Git log</div>
          </div>
          <span className="font-mono text-xs text-[var(--teal-primary)]">── fold(FSRS-5) ──▶</span>
          <div className="w-full rounded-md border border-[var(--teal-border)] bg-[var(--teal-soft)] px-3 py-2 text-center sm:w-auto">
            <div className="font-mono text-[11px] font-medium text-[var(--teal-soft-text)]">In-Memory Deck</div>
            <div className="text-[11px] text-[var(--teal-primary)]">Zero merge conflicts</div>
          </div>
          <span className="font-mono text-xs text-[var(--text-subtle)]">── &lt;8ms ──▶</span>
          <div className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-center sm:w-auto">
            <div className="font-mono text-[11px] font-medium text-[var(--text-primary)]">CLI Session</div>
            <div className="text-[11px] text-[var(--text-muted)]">4,000+ cards</div>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'glaze') {
    return (
      <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] p-4">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="font-mono text-[11px] text-[var(--text-muted)]">CONE 6 REDUCTION · LINE BLEND</span>
          <span className="font-mono text-[11px] font-medium text-[var(--teal-primary)]">12% SILICA PASS</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            { label: '0% SiO2', note: 'Crazed', bg: 'bg-[#C4B89B]', pass: false },
            { label: '8% SiO2', note: 'Micro-craze', bg: 'bg-[#A7A88A]', pass: false },
            { label: '12% SiO2', note: 'Satin · Pass', bg: 'bg-[#7F9484]', pass: true },
            { label: '16% SiO2', note: 'Matte', bg: 'bg-[#8E9B95]', pass: false },
          ].map((tile) => (
            <div
              key={tile.label}
              className={`rounded-md border bg-[var(--bg-surface)] p-2 text-center ${
                tile.pass
                  ? 'border-[var(--teal-primary)] ring-1 ring-[var(--teal-border)]'
                  : 'border-[var(--border-hairline)]'
              }`}
            >
              <div className={`mx-auto mb-1.5 h-9 w-full rounded ${tile.bg}`} />
              <div className="font-mono text-[10px] font-medium text-[var(--text-primary)]">{tile.label}</div>
              <div className="text-[10px] text-[var(--text-muted)]">{tile.note}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'ledger') {
    return (
      <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] p-4">
        <div className="grid grid-cols-1 gap-2.5 text-center sm:grid-cols-3">
          {[
            { step: 'STEP 01', label: 'Scan Tool Card' },
            { step: 'STEP 02', label: 'Tap Member Badge' },
            { step: 'STEP 03', label: 'Syncs Offline' },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5"
            >
              <div className="font-mono text-[10px] font-medium text-[var(--teal-primary)]">{item.step}</div>
              <div className="mt-1 text-xs font-medium text-[var(--text-primary)]">{item.label}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] p-3.5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[var(--teal-soft)] text-[var(--teal-primary)]">
        <ImageIcon className="h-4.5 w-4.5" />
      </div>
      <div className="min-w-0">
        <div className="truncate text-sm font-medium text-[var(--text-primary)]">{title}</div>
        <div className="text-xs text-[var(--text-muted)]">Attached visual artifact</div>
      </div>
    </div>
  );
};

export const AttachmentPreview: React.FC<AttachmentPreviewProps> = ({ attachment, compact = false }) => {
  if (attachment.type === 'code') {
    return (
      <div className="overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[#11171C] text-[#F1F3F1]">
        <div className="flex items-center justify-between border-b border-white/10 bg-[#0C1115] px-3.5 py-2">
          <div className="flex items-center gap-2">
            <Code2 className="h-3.5 w-3.5 text-[#65C7B5]" />
            <span className="font-mono text-xs text-[#F1F3F1]">{attachment.title}</span>
          </div>
          {attachment.subtitle && (
            <span className="hidden text-[11px] text-[#A6B1B5] sm:inline">{attachment.subtitle}</span>
          )}
        </div>
        <pre
          className={`overflow-x-auto p-3.5 font-mono text-xs leading-relaxed text-[#E3E9EC] ${
            compact ? 'max-h-36' : ''
          }`}
        >
          <code>{attachment.codeSnippet}</code>
        </pre>
      </div>
    );
  }

  if (attachment.type === 'link') {
    return (
      <a
        href={attachment.url || '#'}
        onClick={(e) => {
          if (!attachment.url || attachment.url === '#') e.preventDefault();
        }}
        target="_blank"
        rel="noreferrer"
        className="flex items-center justify-between rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 transition-colors hover:border-[var(--teal-primary)]"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <FileText className="h-4 w-4 shrink-0 text-[var(--teal-primary)]" />
          <div className="min-w-0">
            <div className="truncate text-sm font-medium text-[var(--text-primary)]">{attachment.title}</div>
            {attachment.subtitle && (
              <div className="truncate text-xs text-[var(--text-muted)]">{attachment.subtitle}</div>
            )}
          </div>
        </div>
        <ExternalLink className="h-4 w-4 shrink-0 text-[var(--text-subtle)]" />
      </a>
    );
  }

  return (
    <div className="space-y-1.5">
      <VisualArtifact variant={attachment.visualVariant} title={attachment.title} />
      <div className="flex items-center justify-between px-0.5 text-xs text-[var(--text-muted)]">
        <span className="font-medium text-[var(--text-primary)]">{attachment.title}</span>
        {attachment.subtitle && <span className="hidden sm:inline">{attachment.subtitle}</span>}
      </div>
    </div>
  );
};
