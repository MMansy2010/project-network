import React, { useState } from 'react';
import {
  AlertTriangle,
  BotMessageSquare,
  Check,
  CheckCircle2,
  KeyRound,
  Lock,
  MessageSquarePlus,
  Send,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Trash2,
} from 'lucide-react';
import { getEnabledCategoryLabels } from '../ai/contextBuilder';
import { PROVIDER_CATALOG } from '../ai/providers';
import type {
  AIChatMode,
  AIConnectionStatus,
  AIContextCategories,
  AIConversation,
  AIProjectPermission,
  AIProviderId,
} from '../ai/types';
import { Button, Eyebrow, inputFieldClass } from './ui';
import type { Project } from '../types';

export interface AICompanionWorkspaceProps {
  compact?: boolean;
  projects: Project[];
  mode: AIChatMode;
  onChangeMode: (mode: AIChatMode) => void;
  selectedProjectId: string;
  onSelectProject: (projectId: string) => void;
  permission: AIProjectPermission;
  onGrantPermission: (projectId: string) => void;
  onToggleCategory: (projectId: string, category: keyof AIContextCategories) => void;
  onRevokePermission: (projectId: string) => void;
  conversations: AIConversation[];
  activeConversation: AIConversation;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
  onDeleteConversation: (id: string) => void;
  providerId: AIProviderId;
  modelId: string;
  apiKey: string;
  allowExperimentalBrowserDirect: boolean;
  connectionStatus: AIConnectionStatus;
  connectionMessage: string | null;
  isSending: boolean;
  sendError: string | null;
  onChangeProvider: (id: AIProviderId) => void;
  onChangeModel: (id: string) => void;
  onChangeApiKey: (key: string) => void;
  onToggleExperimental: (enabled: boolean) => void;
  onTestConnection: () => void;
  onSendMessage: (prompt: string) => void;
}

const GENERAL_PROMPTS = [
  'How do I write a focused feedback question?',
  'Help me scope a 1-hour milestone',
  'How does the Progress Loop work?',
];

const PROJECT_PROMPTS = [
  'Summarize open feedback on this project',
  'Suggest the next milestone step',
  'Draft a concise revision update',
];

const CATEGORY_LABELS: { key: keyof AIContextCategories; label: string }[] = [
  { key: 'description', label: 'Description & tags' },
  { key: 'milestones', label: 'Milestones & questions' },
  { key: 'feedback', label: 'Peer feedback & statuses' },
  { key: 'revisions', label: 'Revisions & learning notes' },
];

export const AICompanionWorkspace: React.FC<AICompanionWorkspaceProps> = ({
  compact = false,
  projects,
  mode,
  onChangeMode,
  selectedProjectId,
  onSelectProject,
  permission,
  onGrantPermission,
  onToggleCategory,
  onRevokePermission,
  conversations,
  activeConversation,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  providerId,
  modelId,
  apiKey,
  allowExperimentalBrowserDirect,
  connectionStatus,
  connectionMessage,
  isSending,
  sendError,
  onChangeProvider,
  onChangeModel,
  onChangeApiKey,
  onToggleExperimental,
  onTestConnection,
  onSendMessage,
}) => {
  const [draft, setDraft] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const providerSpec = PROVIDER_CATALOG[providerId];
  const selectedProject = projects.find((p) => p.id === selectedProjectId);
  const enabledCategories = getEnabledCategoryLabels(permission.categories);
  const canSendInProjectMode =
    mode === 'general' || (permission.granted && enabledCategories.length > 0 && Boolean(selectedProject));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || isSending || !canSendInProjectMode) return;
    onSendMessage(draft.trim());
    setDraft('');
  };

  return (
    <div className={`grid grid-cols-1 gap-6 ${compact ? '' : 'lg:grid-cols-12'}`}>
      {/* Left Sidebar (Full screen only): Conversation History & Provider Summary */}
      {!compact && (
        <aside className="space-y-5 lg:col-span-4">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
            <div className="flex items-center justify-between">
              <Eyebrow>Conversations</Eyebrow>
              <Button type="button" variant="teal-soft" size="sm" onClick={onNewConversation}>
                <MessageSquarePlus className="h-3.5 w-3.5" />
                New Chat
              </Button>
            </div>

            <div className="mt-3 space-y-1.5">
              {conversations.map((conv) => {
                const active = conv.id === activeConversation.id;
                return (
                  <div
                    key={conv.id}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs transition-colors ${
                      active
                        ? 'border-[var(--teal-border)] bg-[var(--teal-soft)] text-[var(--teal-soft-text)]'
                        : 'border-transparent hover:bg-[var(--bg-surface-elevated)] text-[var(--text-primary)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectConversation(conv.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="truncate font-medium">{conv.title}</div>
                      <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[10px] opacity-80">
                        <span>{conv.mode === 'project' ? 'Project Chat' : 'General'}</span>
                        <span>·</span>
                        <span>{conv.messages.length} msgs</span>
                      </div>
                    </button>
                    {conversations.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteConversation(conv.id)}
                        aria-label={`Delete ${conv.title}`}
                        className="rounded p-1 text-[var(--text-subtle)] hover:text-[var(--danger-text)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Provider Status Card */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <Eyebrow>AI Provider</Eyebrow>
              <button
                type="button"
                onClick={() => setSettingsOpen((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--teal-primary)] hover:underline"
              >
                <Settings2 className="h-3.5 w-3.5" />
                {settingsOpen ? 'Hide Settings' : 'Configure'}
              </button>
            </div>
            <div>
              <div className="text-sm font-semibold text-[var(--text-primary)]">{providerSpec.name}</div>
              <div className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">{modelId}</div>
            </div>
            <div className="flex items-center gap-1.5 text-xs">
              {providerId === 'demo' ? (
                <span className="inline-flex items-center gap-1 rounded border border-[var(--warm-border)] bg-[var(--warm-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--warm-soft-text)]">
                  Simulated Demo · No Key Required
                </span>
              ) : connectionStatus === 'connected' ? (
                <span className="inline-flex items-center gap-1 rounded border border-[var(--teal-border)] bg-[var(--teal-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--teal-soft-text)]">
                  <CheckCircle2 className="h-3 w-3" /> Connected (Experimental)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
                  Backend Proxy Required
                </span>
              )}
            </div>
          </div>
        </aside>
      )}

      {/* Main Companion Area */}
      <div className={`space-y-4 ${compact ? '' : 'lg:col-span-8'}`}>
        {/* Top Controls: Mode Switcher + Provider Settings Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
          <div
            role="group"
            aria-label="AI Companion mode"
            className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] p-0.5 text-xs"
          >
            <button
              type="button"
              onClick={() => onChangeMode('general')}
              className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                mode === 'general'
                  ? 'bg-[var(--teal-primary)] text-[var(--teal-on-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              General Chat
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('project')}
              className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                mode === 'project'
                  ? 'bg-[var(--teal-primary)] text-[var(--teal-on-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Project Chat
            </button>
          </div>

          <div className="flex items-center gap-2">
            {compact && (
              <Button type="button" variant="ghost" size="sm" onClick={onNewConversation}>
                <MessageSquarePlus className="h-3.5 w-3.5" />
                New
              </Button>
            )}
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setSettingsOpen((v) => !v)}
              aria-expanded={settingsOpen}
            >
              <Settings2 className="h-3.5 w-3.5 text-[var(--teal-primary)]" />
              {settingsOpen ? 'Close Settings' : 'Provider Settings'}
            </Button>
          </div>
        </div>

        {/* Provider Settings Panel */}
        {settingsOpen && (
          <section className="space-y-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <Eyebrow className="text-[var(--teal-primary)]">Provider &amp; BYOK Settings</Eyebrow>
              <span className="font-mono text-[10px] text-[var(--text-subtle)]">
                Keys are never persisted
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                  Provider
                </label>
                <select
                  value={providerId}
                  onChange={(e) => onChangeProvider(e.target.value as AIProviderId)}
                  className={inputFieldClass}
                >
                  {Object.values(PROVIDER_CATALOG).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                  Model
                </label>
                <select
                  value={modelId}
                  onChange={(e) => onChangeModel(e.target.value)}
                  className={inputFieldClass}
                >
                  {providerSpec.models.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label} ({m.note})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Security Notice */}
            <div
              className={`rounded-lg border p-3 text-xs leading-relaxed ${
                providerId === 'demo'
                  ? 'border-[var(--teal-border)] bg-[var(--teal-soft)] text-[var(--teal-soft-text)]'
                  : 'border-[var(--warm-border)] bg-[var(--warm-soft)] text-[var(--warm-soft-text)]'
              }`}
            >
              <div className="flex items-start gap-2">
                {providerId === 'demo' ? (
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <div>
                  <div className="font-semibold">{providerSpec.description}</div>
                  <div className="mt-1 opacity-90">{providerSpec.securityNotice}</div>
                </div>
              </div>
            </div>

            {/* Experimental Direct-Browser Opt-In (Gemini only) */}
            {providerId === 'gemini' && (
              <div className="space-y-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] p-3.5">
                <label className="flex cursor-pointer items-start gap-2.5 text-xs">
                  <input
                    type="checkbox"
                    checked={allowExperimentalBrowserDirect}
                    onChange={(e) => onToggleExperimental(e.target.checked)}
                    className="mt-0.5 accent-[var(--teal-primary)]"
                  />
                  <span className="text-[var(--text-primary)]">
                    <strong>Enable experimental direct-browser Gemini calls</strong> (unsafe for
                    production; in-memory keys can still be exposed via browser memory, extensions,
                    or XSS). Leave unchecked unless testing locally with a disposable key.
                  </span>
                </label>

                {allowExperimentalBrowserDirect && (
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="relative flex-1">
                      <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-subtle)]" />
                      <input
                        type="password"
                        autoComplete="off"
                        value={apiKey}
                        onChange={(e) => onChangeApiKey(e.target.value)}
                        placeholder="Session-only Gemini API key (never stored)..."
                        className={`${inputFieldClass} pl-8 font-mono text-xs`}
                      />
                    </div>
                    {apiKey && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => onChangeApiKey('')}
                      >
                        Clear Key
                      </Button>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-[var(--text-muted)]">
                {connectionMessage || 'Ready to test provider connection.'}
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={onTestConnection}
                disabled={connectionStatus === 'testing'}
              >
                {connectionStatus === 'testing' ? 'Testing...' : 'Test Connection'}
              </Button>
            </div>
          </section>
        )}

        {/* Mode Banner & Project Context Permission Gate */}
        {mode === 'general' ? (
          <div className="flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs text-[var(--text-muted)]">
            <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--teal-primary)]" />
            <span>
              <strong>General Chat:</strong> Zero project data is shared. Available for brainstorming,
              planning, and learning.
            </span>
          </div>
        ) : (
          <section className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 flex-1">
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Target Project (Read-Only Context)
                </label>
                <select
                  value={selectedProjectId}
                  onChange={(e) => onSelectProject(e.target.value)}
                  className={inputFieldClass}
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.currentVersion})
                    </option>
                  ))}
                </select>
              </div>

              {permission.granted && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => onRevokePermission(selectedProjectId)}
                  className="self-start sm:self-end text-[var(--danger-text)] border-[var(--danger-border)]"
                >
                  <ShieldOff className="h-3.5 w-3.5" />
                  Revoke &amp; Disconnect
                </Button>
              )}
            </div>

            {!permission.granted ? (
              <div className="rounded-lg border border-[var(--warm-border)] bg-[var(--warm-soft)] p-3.5 text-xs">
                <div className="flex items-start gap-2 text-[var(--warm-soft-text)]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <div className="font-semibold">Permission required to read project context</div>
                    <p className="mt-1 leading-relaxed">
                      Allow the AI Companion to read selected read-only details from{' '}
                      <strong>{selectedProject?.title}</strong>. It will never edit or publish
                      content automatically.
                    </p>
                  </div>
                </div>
                <div className="mt-3">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() => onGrantPermission(selectedProjectId)}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Grant Read-Only Access
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-2 border-t border-[var(--border-hairline)] pt-3">
                <div className="text-[11px] font-medium text-[var(--text-muted)]">
                  Choose which context categories to share:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORY_LABELS.map(({ key, label }) => {
                    const active = permission.categories[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => onToggleCategory(selectedProjectId, key)}
                        aria-pressed={active}
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                          active
                            ? 'border-[var(--teal-border)] bg-[var(--teal-soft)] text-[var(--teal-soft-text)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] text-[var(--text-subtle)]'
                        }`}
                      >
                        {active && <Check className="h-3 w-3" />}
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Chat Thread */}
        <div className="flex flex-col rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <div
            className={`space-y-3 overflow-y-auto p-4 ${
              compact ? 'max-h-[260px] min-h-[180px]' : 'max-h-[440px] min-h-[300px]'
            }`}
          >
            {activeConversation.messages.length === 0 ? (
              <div className="py-6 text-center">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[var(--teal-soft)] text-[var(--teal-primary)]">
                  <BotMessageSquare className="h-5 w-5" />
                </div>
                <p className="mt-2.5 text-sm font-medium text-[var(--text-primary)]">
                  {mode === 'general'
                    ? 'Ask anything about scoping milestones or structuring feedback'
                    : permission.granted
                    ? `Ask about ${selectedProject?.title}`
                    : 'Grant read-only project permission above to start Project Chat'}
                </p>
                <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                  {(mode === 'general' ? GENERAL_PROMPTS : PROJECT_PROMPTS).map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      disabled={!canSendInProjectMode}
                      onClick={() => onSendMessage(chip)}
                      className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-1 text-xs text-[var(--text-primary)] transition-colors hover:border-[var(--teal-primary)] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              activeConversation.messages.map((msg) => {
                if (msg.role === 'system-notice') {
                  return (
                    <div
                      key={msg.id}
                      className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-center text-xs text-[var(--text-muted)]"
                    >
                      {msg.content}
                    </div>
                  );
                }

                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`rounded-lg border p-3.5 text-sm ${
                      isUser
                        ? 'ml-6 border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)]'
                        : 'mr-4 border-[var(--teal-border)] bg-[var(--teal-soft)]/45'
                    }`}
                  >
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-[var(--text-primary)]">
                          {isUser ? 'You' : 'AI Companion'}
                        </span>
                        {!isUser && (
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-medium ${
                              msg.isSimulated
                                ? 'border border-[var(--warm-border)] bg-[var(--warm-soft)] text-[var(--warm-soft-text)]'
                                : 'border border-[var(--teal-border)] bg-[var(--bg-surface)] text-[var(--teal-soft-text)]'
                            }`}
                          >
                            {msg.isSimulated ? 'Simulated Demo' : msg.modelId}
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[10px] text-[var(--text-subtle)]">
                        {msg.timestamp}
                      </span>
                    </div>
                    <div className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-primary)]">
                      {msg.content}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {sendError && (
            <div
              role="alert"
              className="mx-4 mb-2 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2 text-xs text-[var(--danger-text)]"
            >
              {sendError}
            </div>
          )}

          {/* Composer */}
          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-2 border-t border-[var(--border-hairline)] p-3 sm:flex-row"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              disabled={!canSendInProjectMode || isSending}
              placeholder={
                !canSendInProjectMode
                  ? 'Grant project context access above to ask about this project...'
                  : mode === 'general'
                  ? 'Ask about milestones, feedback, or learning...'
                  : `Ask about ${selectedProject?.title || 'this project'}...`
              }
              className={inputFieldClass}
            />
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={!draft.trim() || !canSendInProjectMode || isSending}
            >
              <Send className="h-3.5 w-3.5" />
              {isSending ? 'Sending...' : 'Send'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};
