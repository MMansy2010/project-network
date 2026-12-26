import React from 'react';
import { Compass, GitCommitHorizontal, MessageCircleQuestion, Sparkles } from 'lucide-react';
import type { MilestoneStage } from '../types';

interface StagePillProps {
  stage: MilestoneStage;
  revisionOfVersion?: string;
}

export const StagePill: React.FC<StagePillProps> = ({ stage, revisionOfVersion }) => {
  switch (stage) {
    case 'feedback-requested':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--warm-border)] bg-[var(--warm-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--warm-soft-text)]">
          <MessageCircleQuestion className="h-3.5 w-3.5 text-[var(--warm-accent)]" />
          Open Feedback
        </span>
      );
    case 'revised':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--teal-border)] bg-[var(--teal-soft)] px-2.5 py-0.5 text-xs font-medium text-[var(--teal-soft-text)]">
          <GitCommitHorizontal className="h-3.5 w-3.5 text-[var(--teal-primary)]" />
          {revisionOfVersion ? `Revised from ${revisionOfVersion}` : 'Revised & Learned'}
        </span>
      );
    case 'prototype':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-2.5 py-0.5 text-xs font-medium text-[var(--text-muted)]">
          <Sparkles className="h-3.5 w-3.5 text-[var(--text-muted)]" />
          Prototype
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-2.5 py-0.5 text-xs font-medium text-[var(--text-muted)]">
          <Compass className="h-3.5 w-3.5 text-[var(--text-subtle)]" />
          Exploration
        </span>
      );
  }
};
