import React from 'react';
import { AICompanionWorkspace, type AICompanionWorkspaceProps } from '../components/AICompanionWorkspace';
import { Eyebrow } from '../components/ui';

type AICompanionScreenProps = Omit<AICompanionWorkspaceProps, 'compact'>;

export const AICompanionScreen: React.FC<AICompanionScreenProps> = (props) => {
  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--border-hairline)] pb-5">
        <Eyebrow className="text-[var(--teal-primary)]">AI Companion · Opt-In Assistant</Eyebrow>
        <h1 className="mt-1 font-serif text-3xl font-medium text-[var(--text-primary)] sm:text-4xl">
          Think Through Your Work in Progress
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-[var(--text-muted)]">
          Brainstorm, summarize peer feedback, or draft milestone updates. General Chat shares zero
          project data; Project Chat reads only the categories you explicitly approve.
        </p>
      </div>

      <AICompanionWorkspace {...props} compact={false} />
    </div>
  );
};
