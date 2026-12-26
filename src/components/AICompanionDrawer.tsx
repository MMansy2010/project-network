import React, { useState } from 'react';
import { BotMessageSquare, Maximize2, X } from 'lucide-react';
import { AICompanionWorkspace, type AICompanionWorkspaceProps } from './AICompanionWorkspace';

interface AICompanionDrawerProps extends Omit<AICompanionWorkspaceProps, 'compact'> {
  onOpenFullScreen: () => void;
}

export const AICompanionDrawer: React.FC<AICompanionDrawerProps> = ({
  onOpenFullScreen,
  ...workspaceProps
}) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Floating Launcher (positioned cleanly above mobile bottom nav & away from primary form actions) */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open AI Companion"
          className="fixed bottom-20 right-4 z-30 inline-flex items-center gap-2 rounded-full border border-[var(--teal-border)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs font-semibold text-[var(--text-primary)] shadow-md transition-colors hover:border-[var(--teal-primary)] hover:bg-[var(--teal-soft)] md:bottom-6 md:right-6"
        >
          <BotMessageSquare className="h-4 w-4 text-[var(--teal-primary)]" />
          <span className="hidden sm:inline">AI Companion</span>
        </button>
      )}

      {/* Responsive Slide-Over Drawer */}
      {open && (
        <div
          role="dialog"
          aria-label="AI Companion Drawer"
          className="fixed bottom-20 left-3 right-3 z-50 flex max-h-[78vh] flex-col overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] shadow-2xl sm:left-auto sm:right-6 sm:w-[440px] md:bottom-6"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3">
            <div className="flex items-center gap-2">
              <BotMessageSquare className="h-4 w-4 text-[var(--teal-primary)]" />
              <span className="font-serif text-base font-medium text-[var(--text-primary)]">
                AI Companion
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenFullScreen();
                }}
                title="Open full AI Companion view"
                aria-label="Open full AI Companion view"
                className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)]"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close AI Companion"
                className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="overflow-y-auto p-3.5">
            <AICompanionWorkspace {...workspaceProps} compact />
          </div>
        </div>
      )}
    </>
  );
};
