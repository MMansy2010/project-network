import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Bookmark,
  Check,
  CheckCircle2,
  GitCommitHorizontal,
  GitCompare,
  Heart,
  MessageCircle,
  MessageCircleQuestion,
  PenSquare,
  Send,
  ThumbsUp,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { AttachmentPreview } from '../components/AttachmentPreview';
import { StagePill } from '../components/StagePill';
import { Button, Eyebrow, inputFieldClass } from '../components/ui';
import type {
  FeedbackCategory,
  FeedbackStatus,
  Milestone,
  Project,
  StructuredFeedbackBody,
} from '../types';

interface ProjectProgressScreenProps {
  projects: Project[];
  activeProject: Project;
  focusMilestoneId?: string | null;
  onClearFocusMilestone?: () => void;
  onSelectProject: (projectId: string) => void;
  onBackToFeed: () => void;
  onPublishForProject: (projectId: string) => void;
  onToggleFollow: (projectId: string) => void;
  onToggleBookmark: (projectId: string) => void;
  onToggleEndorse: (projectId: string, milestoneId: string) => void;
  onAddComment: (
    projectId: string,
    milestoneId: string,
    body: string,
    category: FeedbackCategory,
    structured?: StructuredFeedbackBody
  ) => void;
  onAddReply: (
    projectId: string,
    milestoneId: string,
    commentId: string,
    body: string
  ) => void;
  onToggleHelpfulComment: (projectId: string, milestoneId: string, commentId: string) => void;
  onSetFeedbackStatus: (
    projectId: string,
    milestoneId: string,
    commentId: string,
    status: FeedbackStatus,
    statusNote?: string
  ) => void;
}

type TimelineFilter = 'all' | 'feedback' | 'revisions';

const CATEGORY_STYLES: Record<FeedbackCategory, { label: string; className: string }> = {
  critique: {
    label: 'Critique',
    className: 'border-[var(--danger-border)] bg-[var(--danger-soft)] text-[var(--danger-text)]',
  },
  suggestion: {
    label: 'Suggestion',
    className: 'border-[var(--teal-border)] bg-[var(--teal-soft)] text-[var(--teal-soft-text)]',
  },
  question: {
    label: 'Question',
    className: 'border-[var(--warm-border)] bg-[var(--warm-soft)] text-[var(--warm-soft-text)]',
  },
  encouragement: {
    label: 'Encouragement',
    className: 'border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] text-[var(--text-muted)]',
  },
};

export const ProjectProgressScreen: React.FC<ProjectProgressScreenProps> = ({
  projects,
  activeProject,
  focusMilestoneId,
  onClearFocusMilestone,
  onSelectProject,
  onBackToFeed,
  onPublishForProject,
  onToggleFollow,
  onToggleBookmark,
  onToggleEndorse,
  onAddComment,
  onAddReply,
  onToggleHelpfulComment,
  onSetFeedbackStatus,
}) => {
  const [timelineFilter, setTimelineFilter] = useState<TimelineFilter>('all');
  const [newestFirst, setNewestFirst] = useState(true);
  const [highlightedMilestoneId, setHighlightedMilestoneId] = useState<string | null>(null);

  useEffect(() => {
    if (!focusMilestoneId) return;
    const exists = activeProject.milestones.some((m) => m.id === focusMilestoneId);
    if (!exists) {
      onClearFocusMilestone?.();
      return;
    }

    const scrollTimer = window.setTimeout(() => {
      const el = document.getElementById(`milestone-${focusMilestoneId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedMilestoneId(focusMilestoneId);
      }
      onClearFocusMilestone?.();
    }, 60);

    const clearHighlightTimer = window.setTimeout(() => {
      setHighlightedMilestoneId((prev) => (prev === focusMilestoneId ? null : prev));
    }, 2400);

    return () => {
      window.clearTimeout(scrollTimer);
      window.clearTimeout(clearHighlightTimer);
    };
  }, [focusMilestoneId, activeProject.milestones, onClearFocusMilestone]);

  // Before / After Comparison state
  const [compareOpen, setCompareOpen] = useState(() => activeProject.milestones.length >= 2);
  const [beforeVersionId, setBeforeVersionId] = useState<string>(() => {
    const ms = activeProject.milestones;
    return ms.length >= 2 ? ms[ms.length - 2].id : ms[0]?.id || '';
  });
  const [afterVersionId, setAfterVersionId] = useState<string>(() => {
    const ms = activeProject.milestones;
    return ms.length >= 1 ? ms[ms.length - 1].id : '';
  });

  // Reset comparison defaults when switching project
  const handleProjectSwitch = (projectId: string) => {
    onSelectProject(projectId);
    const target = projects.find((p) => p.id === projectId);
    if (target && target.milestones.length >= 2) {
      setBeforeVersionId(target.milestones[target.milestones.length - 2].id);
      setAfterVersionId(target.milestones[target.milestones.length - 1].id);
      setCompareOpen(true);
    } else {
      setCompareOpen(false);
    }
  };

  // Per-milestone feedback composer state
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [commentCategories, setCommentCategories] = useState<Record<string, FeedbackCategory>>({});
  const [structuredOpenFor, setStructuredOpenFor] = useState<Record<string, boolean>>({});
  const [structuredDrafts, setStructuredDrafts] = useState<
    Record<string, { worksWell: string; couldImprove: string; nextStep: string }>
  >({});

  // Reply & Not-Adopted note state
  const [replyOpenFor, setReplyOpenFor] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [notAdoptedOpenFor, setNotAdoptedOpenFor] = useState<string | null>(null);
  const [notAdoptedNotes, setNotAdoptedNotes] = useState<Record<string, string>>({});

  const totalComments = useMemo(
    () => activeProject.milestones.reduce((sum, m) => sum + m.comments.length, 0),
    [activeProject]
  );

  const hasFeedbackRequest = activeProject.milestones.some((m) => Boolean(m.feedbackQuestion));
  const hasRevision = activeProject.milestones.some((m) => m.stage === 'revised');
  const hasLearningNote = activeProject.milestones.some((m) => Boolean(m.whatWasLearned));

  const loopChecks = [
    { label: 'Created', done: true },
    { label: 'Milestone', done: activeProject.milestones.length > 0 },
    { label: 'Question Asked', done: hasFeedbackRequest },
    { label: 'Feedback Received', done: totalComments > 0 },
    { label: 'Revised', done: hasRevision },
    { label: 'Learned', done: hasLearningNote },
  ];

  const displayedMilestones: Milestone[] = useMemo(() => {
    const filtered = activeProject.milestones.filter((m) => {
      if (timelineFilter === 'feedback') return Boolean(m.feedbackQuestion) || m.comments.length > 0;
      if (timelineFilter === 'revisions') return m.stage === 'revised';
      return true;
    });
    return newestFirst ? [...filtered].reverse() : filtered;
  }, [activeProject.milestones, timelineFilter, newestFirst]);

  // Resolve Before / After milestones safely & enforce chronological order (older < newer)
  const { beforeMilestone, afterMilestone, beforeIndex, afterIndex } = useMemo(() => {
    const ms = activeProject.milestones;
    if (ms.length < 2) {
      return {
        beforeMilestone: ms[0],
        afterMilestone: ms[0],
        beforeIndex: 0,
        afterIndex: 0,
      };
    }

    let bIdx = ms.findIndex((m) => m.id === beforeVersionId);
    let aIdx = ms.findIndex((m) => m.id === afterVersionId);

    if (bIdx === -1) bIdx = ms.length - 2;
    if (aIdx === -1) aIdx = ms.length - 1;

    if (bIdx >= aIdx) {
      if (aIdx > 0) {
        bIdx = aIdx - 1;
      } else {
        bIdx = 0;
        aIdx = 1;
      }
    }

    return {
      beforeMilestone: ms[bIdx],
      afterMilestone: ms[aIdx],
      beforeIndex: bIdx,
      afterIndex: aIdx,
    };
  }, [activeProject.milestones, beforeVersionId, afterVersionId]);

  const handleBeforeChange = (nextBeforeId: string) => {
    const ms = activeProject.milestones;
    const nextBIdx = ms.findIndex((m) => m.id === nextBeforeId);
    setBeforeVersionId(nextBeforeId);
    if (nextBIdx !== -1 && afterIndex <= nextBIdx) {
      const nextAIdx = Math.min(ms.length - 1, nextBIdx + 1);
      setAfterVersionId(ms[nextAIdx].id);
    }
  };

  const handleAfterChange = (nextAfterId: string) => {
    const ms = activeProject.milestones;
    const nextAIdx = ms.findIndex((m) => m.id === nextAfterId);
    setAfterVersionId(nextAfterId);
    if (nextAIdx !== -1 && beforeIndex >= nextAIdx) {
      const nextBIdx = Math.max(0, nextAIdx - 1);
      setBeforeVersionId(ms[nextBIdx].id);
    }
  };

  const influencingFeedback = useMemo(() => {
    if (!afterMilestone) return [];
    const allComments = activeProject.milestones.flatMap((m) =>
      m.comments.map((c) => ({ ...c, fromVersion: m.version }))
    );
    const idSet = new Set(afterMilestone.influencedByCommentIds || []);
    return allComments.filter(
      (c) => idSet.has(c.id) || c.incorporatedInVersion === afterMilestone.version
    );
  }, [activeProject.milestones, afterMilestone]);

  const handleSubmitComment = (e: React.FormEvent, milestoneId: string) => {
    e.preventDefault();
    const isStructured = Boolean(structuredOpenFor[milestoneId]);
    const cat = commentCategories[milestoneId] || 'suggestion';

    if (isStructured) {
      const s = structuredDrafts[milestoneId] || { worksWell: '', couldImprove: '', nextStep: '' };
      if (!s.worksWell.trim() && !s.couldImprove.trim() && !s.nextStep.trim()) return;
      const summaryBody =
        s.nextStep.trim() || s.couldImprove.trim() || s.worksWell.trim();
      onAddComment(activeProject.id, milestoneId, summaryBody, cat, {
        worksWell: s.worksWell.trim() || undefined,
        couldImprove: s.couldImprove.trim() || undefined,
        nextStep: s.nextStep.trim() || undefined,
      });
      setStructuredDrafts((prev) => ({
        ...prev,
        [milestoneId]: { worksWell: '', couldImprove: '', nextStep: '' },
      }));
      return;
    }

    const text = (commentDrafts[milestoneId] || '').trim();
    if (!text) return;
    onAddComment(activeProject.id, milestoneId, text, cat);
    setCommentDrafts((prev) => ({ ...prev, [milestoneId]: '' }));
  };

  const handleSubmitReply = (e: React.FormEvent, milestoneId: string, commentId: string) => {
    e.preventDefault();
    const text = (replyDrafts[commentId] || '').trim();
    if (!text) return;
    onAddReply(activeProject.id, milestoneId, commentId, text);
    setReplyDrafts((prev) => ({ ...prev, [commentId]: '' }));
    setReplyOpenFor(null);
  };

  const handleConfirmNotAdopted = (e: React.FormEvent, milestoneId: string, commentId: string) => {
    e.preventDefault();
    onSetFeedbackStatus(
      activeProject.id,
      milestoneId,
      commentId,
      'not-adopted',
      notAdoptedNotes[commentId]
    );
    setNotAdoptedOpenFor(null);
  };

  return (
    <div className="space-y-8">
      {/* Breadcrumb & Responsive Project Switcher */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={onBackToFeed}
          className="inline-flex items-center gap-1.5 self-start text-xs font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Home Feed
        </button>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          <span className="shrink-0 text-xs text-[var(--text-muted)]">Switch project:</span>
          <select
            value={activeProject.id}
            onChange={(e) => handleProjectSwitch(e.target.value)}
            aria-label="Switch project"
            className="min-w-0 max-w-full flex-1 truncate rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--teal-primary)] sm:max-w-xs sm:flex-initial"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} ({p.currentVersion})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Project Editorial Masthead */}
      <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
          <div className="max-w-3xl space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[var(--teal-primary)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--teal-on-primary)]">
                {activeProject.currentVersion}
              </span>
              <span className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-2.5 py-0.5 text-xs font-medium text-[var(--text-primary)]">
                {activeProject.category}
              </span>
              <span className="font-mono text-xs text-[var(--text-muted)]">
                Started {activeProject.startedAt} · Updated {activeProject.updatedAt}
              </span>
            </div>

            <h1 className="font-serif text-3xl font-medium text-[var(--text-primary)] sm:text-4xl">
              {activeProject.title}
            </h1>
            <p className="text-base leading-relaxed text-[var(--text-muted)]">{activeProject.tagline}</p>
            {activeProject.description !== activeProject.tagline && (
              <p className="text-sm leading-relaxed text-[var(--text-subtle)]">{activeProject.description}</p>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-[var(--text-muted)]">
              <span className="font-semibold text-[var(--text-primary)]">{activeProject.authorName}</span>
              <span className="font-mono text-[var(--text-subtle)]">
                {activeProject.authorHandle}@{activeProject.authorInstance}
              </span>
              <span aria-hidden="true">·</span>
              <span>{activeProject.authorRole}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onToggleFollow(activeProject.id)}
              aria-pressed={Boolean(activeProject.isFollowing)}
              className={activeProject.isFollowing ? 'bg-[var(--bg-surface-elevated)]' : ''}
            >
              {activeProject.isFollowing ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--teal-primary)]" />
                  Following ({activeProject.followersCount})
                </>
              ) : (
                <>
                  <UserPlus className="h-3.5 w-3.5" />
                  Follow ({activeProject.followersCount})
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onToggleBookmark(activeProject.id)}
              aria-label="Bookmark project"
              aria-pressed={Boolean(activeProject.isBookmarked)}
              className={
                activeProject.isBookmarked
                  ? 'border-[var(--teal-border)] bg-[var(--teal-soft)] text-[var(--teal-soft-text)]'
                  : ''
              }
            >
              <Bookmark
                className={`h-3.5 w-3.5 ${
                  activeProject.isBookmarked ? 'fill-[var(--teal-primary)] text-[var(--teal-primary)]' : ''
                }`}
              />
              {activeProject.isBookmarked ? 'Saved' : 'Save'}
            </Button>

            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => onPublishForProject(activeProject.id)}
            >
              <PenSquare className="h-3.5 w-3.5" />
              Publish Revision / Update
            </Button>
          </div>
        </div>

        {/* Progress Loop Tracker */}
        <div className="mt-7 border-t border-[var(--border-hairline)] pt-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <Eyebrow className="text-[var(--teal-primary)]">Progress Loop Story</Eyebrow>
            <span className="font-mono text-xs text-[var(--text-muted)]">
              {activeProject.milestones.length}{' '}
              {activeProject.milestones.length === 1 ? 'version' : 'versions'} · {totalComments} feedback notes
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {loopChecks.map((step, i) => (
              <div
                key={step.label}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
                  step.done
                    ? 'border-[var(--teal-border)] bg-[var(--teal-soft)] text-[var(--teal-soft-text)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] text-[var(--text-subtle)]'
                }`}
              >
                <CheckCircle2
                  className={`h-3.5 w-3.5 shrink-0 ${
                    step.done ? 'text-[var(--teal-primary)]' : 'text-[var(--border-strong)]'
                  }`}
                />
                <span className="truncate">
                  {i + 1}. {step.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Before / After Revision Comparison Panel */}
      {activeProject.milestones.length >= 2 && (
        <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <GitCompare className="h-4.5 w-4.5 text-[var(--teal-primary)]" />
              <div>
                <Eyebrow className="text-[var(--teal-primary)]">Before / After Comparison</Eyebrow>
                <h2 className="font-serif text-xl font-medium text-[var(--text-primary)]">
                  Compare Two Versions
                </h2>
              </div>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setCompareOpen((v) => !v)}
              aria-expanded={compareOpen}
            >
              {compareOpen ? 'Hide Comparison' : 'Compare Versions'}
            </Button>
          </div>

          {compareOpen && beforeMilestone && afterMilestone && (
            <div className="mt-5 space-y-5 border-t border-[var(--border-hairline)] pt-5">
              {/* Version Selectors */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                    Before (Previous Version)
                  </label>
                  <select
                    value={beforeMilestone.id}
                    onChange={(e) => handleBeforeChange(e.target.value)}
                    className={inputFieldClass}
                  >
                    {activeProject.milestones.map((m, idx) => (
                      <option
                        key={m.id}
                        value={m.id}
                        disabled={idx >= activeProject.milestones.length - 1}
                      >
                        {m.version} — {m.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-[var(--teal-primary)]">
                    After (New Version)
                  </label>
                  <select
                    value={afterMilestone.id}
                    onChange={(e) => handleAfterChange(e.target.value)}
                    className={inputFieldClass}
                  >
                    {activeProject.milestones.map((m, idx) => (
                      <option key={m.id} value={m.id} disabled={idx <= beforeIndex}>
                        {m.version} — {m.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Side-by-Side Comparison */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--text-primary)]">
                      Before · {beforeMilestone.version}
                    </span>
                    <StagePill stage={beforeMilestone.stage} />
                  </div>
                  <h3 className="mt-2.5 text-sm font-semibold text-[var(--text-primary)]">
                    {beforeMilestone.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                    {beforeMilestone.summary}
                  </p>
                  {beforeMilestone.feedbackQuestion && (
                    <div className="mt-3 border-t border-[var(--border-hairline)] pt-2.5 text-xs text-[var(--warm-soft-text)]">
                      <span className="font-semibold">Asked:</span> {beforeMilestone.feedbackQuestion}
                    </div>
                  )}
                </div>

                <div className="rounded-lg border border-[var(--teal-border)] bg-[var(--teal-soft)] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-[var(--teal-primary)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--teal-on-primary)]">
                      After · {afterMilestone.version}
                    </span>
                    <StagePill
                      stage={afterMilestone.stage}
                      revisionOfVersion={afterMilestone.revisionOfVersion}
                    />
                  </div>
                  <h3 className="mt-2.5 text-sm font-semibold text-[var(--text-primary)]">
                    {afterMilestone.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-primary)]">
                    {afterMilestone.summary}
                  </p>
                </div>
              </div>

              {/* What Changed + What Was Learned + Influencing Feedback */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {(afterMilestone.whatChanged?.length || afterMilestone.whatWasLearned) && (
                  <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] p-4">
                    <Eyebrow className="text-[var(--teal-primary)]">What Changed &amp; Learned</Eyebrow>
                    {afterMilestone.whatChanged && afterMilestone.whatChanged.length > 0 && (
                      <ul className="mt-2 space-y-1.5 text-xs text-[var(--text-primary)]">
                        {afterMilestone.whatChanged.map((c, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--teal-primary)]" />
                            <span>{c}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {afterMilestone.whatWasLearned && (
                      <blockquote className="mt-3 border-l-2 border-[var(--teal-primary)] pl-3 font-serif text-sm italic text-[var(--text-primary)]">
                        “{afterMilestone.whatWasLearned}”
                      </blockquote>
                    )}
                  </div>
                )}

                <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] p-4">
                  <Eyebrow>Feedback That Influenced {afterMilestone.version}</Eyebrow>
                  {influencingFeedback.length === 0 ? (
                    <p className="mt-2 text-xs text-[var(--text-muted)]">
                      No feedback items are linked to {afterMilestone.version} yet. Mark peer feedback as
                      “Addressed” or link it when publishing a revision.
                    </p>
                  ) : (
                    <div className="mt-2.5 space-y-2.5">
                      {influencingFeedback.map((cmt) => (
                        <div
                          key={cmt.id}
                          className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[var(--text-primary)]">
                              {cmt.authorName}
                            </span>
                            <span className="font-mono text-[10px] text-[var(--teal-primary)]">
                              from {cmt.fromVersion}
                            </span>
                          </div>
                          <p className="mt-1 text-[var(--text-muted)]">{cmt.body}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Timeline Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 text-xs">
          {[
            { id: 'all' as TimelineFilter, label: 'All Versions' },
            { id: 'feedback' as TimelineFilter, label: 'Feedback Threads' },
            { id: 'revisions' as TimelineFilter, label: 'Revisions & Learnings' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTimelineFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                timelineFilter === tab.id
                  ? 'bg-[var(--teal-primary)] text-[var(--teal-on-primary)]'
                  : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <Button type="button" variant="secondary" size="sm" onClick={() => setNewestFirst((v) => !v)}>
          <ArrowUpDown className="h-3.5 w-3.5 text-[var(--text-muted)]" />
          {newestFirst ? 'Newest first' : 'Chronological (v0.1 → latest)'}
        </Button>
      </div>

      {/* Revision Story Timeline */}
      {displayedMilestones.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center">
          <h3 className="font-serif text-xl font-medium text-[var(--text-primary)]">
            {activeProject.milestones.length === 0
              ? 'No milestones published yet'
              : 'No milestones match this filter'}
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--text-muted)]">
            {activeProject.milestones.length === 0
              ? 'Start the Progress Loop by publishing v0.1 and asking a focused feedback question.'
              : 'Try switching back to All Versions to view the full project history.'}
          </p>
          <div className="mt-5">
            {activeProject.milestones.length === 0 ? (
              <Button type="button" variant="primary" onClick={() => onPublishForProject(activeProject.id)}>
                Publish v0.1 Milestone
              </Button>
            ) : (
              <Button type="button" variant="secondary" onClick={() => setTimelineFilter('all')}>
                Show All Versions
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="relative space-y-6 pl-0 sm:pl-7">
          <div className="absolute bottom-6 left-2.5 top-6 hidden w-px bg-[var(--border-strong)] sm:block" />

          {displayedMilestones.map((milestone) => {
            const draft = commentDrafts[milestone.id] || '';
            const selectedCat = commentCategories[milestone.id] || 'suggestion';
            const isStructured = Boolean(structuredOpenFor[milestone.id]);
            const sDraft = structuredDrafts[milestone.id] || {
              worksWell: '',
              couldImprove: '',
              nextStep: '',
            };
            const isRevised = milestone.stage === 'revised';
            const isFeedback = milestone.stage === 'feedback-requested';

            const isHighlighted = highlightedMilestoneId === milestone.id;
            const cardBorderAccent = isRevised
              ? 'border-[var(--border-hairline)] border-l-[3px] border-l-[var(--teal-primary)]'
              : isFeedback
              ? 'border-[var(--border-hairline)] border-l-[3px] border-l-[var(--warm-accent)]'
              : 'border-[var(--border-hairline)]';

            return (
              <article
                key={milestone.id}
                id={`milestone-${milestone.id}`}
                className={`relative scroll-mt-20 rounded-xl border bg-[var(--bg-surface)] p-5 transition-all duration-300 sm:p-7 ${cardBorderAccent} ${
                  isHighlighted ? 'ring-2 ring-[var(--teal-primary)] ring-offset-2 ring-offset-[var(--bg-canvas)]' : ''
                }`}
              >
                <span
                  className={`absolute -left-[25px] top-8 hidden h-3.5 w-3.5 rounded-full border-2 border-[var(--bg-canvas)] sm:block ${
                    isRevised
                      ? 'bg-[var(--teal-primary)]'
                      : isFeedback
                      ? 'bg-[var(--warm-accent)]'
                      : 'bg-[var(--text-subtle)]'
                  }`}
                />

                {/* Milestone Header */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--text-primary)]">
                        {milestone.version}
                      </span>
                      <StagePill stage={milestone.stage} revisionOfVersion={milestone.revisionOfVersion} />
                      <span className="text-xs text-[var(--text-subtle)]">· {milestone.createdAt}</span>
                    </div>
                    <h2 className="font-serif text-xl font-medium text-[var(--text-primary)] sm:text-2xl">
                      {milestone.title}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleEndorse(activeProject.id, milestone.id)}
                    aria-pressed={Boolean(milestone.isEndorsedByMe)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      milestone.isEndorsedByMe
                        ? 'border-[var(--teal-border)] bg-[var(--teal-soft)] text-[var(--teal-soft-text)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:bg-[var(--bg-surface-elevated)]'
                    }`}
                  >
                    <Heart
                      className={`h-3.5 w-3.5 ${
                        milestone.isEndorsedByMe
                          ? 'fill-[var(--teal-primary)] text-[var(--teal-primary)]'
                          : ''
                      }`}
                    />
                    {milestone.endorsements}
                  </button>
                </div>

                {/* Summary */}
                <p className="mt-3 text-sm leading-relaxed text-[var(--text-primary)]">{milestone.summary}</p>

                {/* Attachments */}
                {milestone.attachments.length > 0 && (
                  <div className="mt-4 space-y-3">
                    {milestone.attachments.map((att) => (
                      <AttachmentPreview key={att.id} attachment={att} />
                    ))}
                  </div>
                )}

                {/* What Changed & What Was Learned */}
                {(milestone.whatChanged?.length || milestone.whatWasLearned) && (
                  <div className="mt-5 rounded-lg border border-[var(--teal-border)] bg-[var(--teal-soft)] p-4 sm:p-5">
                    <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--teal-soft-text)]">
                      <GitCommitHorizontal className="h-4 w-4 text-[var(--teal-primary)]" />
                      What Changed &amp; What Was Learned
                    </div>
                    {milestone.whatChanged && milestone.whatChanged.length > 0 && (
                      <ul className="mt-2.5 space-y-1.5 text-sm text-[var(--text-primary)]">
                        {milestone.whatChanged.map((c, idx) => (
                          <li key={idx} className="flex items-start gap-2.5">
                            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--teal-primary)]" />
                            <span>{c}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {milestone.whatWasLearned && (
                      <div className="mt-3.5 border-t border-[var(--teal-border)] pt-3">
                        <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--teal-soft-text)]">
                          Key Learning Note
                        </div>
                        <blockquote className="mt-1.5 border-l-2 border-[var(--teal-primary)] pl-3 font-serif text-base italic leading-relaxed text-[var(--text-primary)]">
                          “{milestone.whatWasLearned}”
                        </blockquote>
                      </div>
                    )}
                  </div>
                )}

                {/* Structured Review Request */}
                {milestone.feedbackQuestion && (
                  <div className="mt-5 rounded-lg border border-[var(--warm-border)] bg-[var(--warm-soft)] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--warm-soft-text)]">
                        <MessageCircleQuestion className="h-4 w-4 text-[var(--warm-accent)]" />
                        Review Request
                      </span>
                      {milestone.feedbackFocusTags && (
                        <div className="flex flex-wrap gap-1.5">
                          {milestone.feedbackFocusTags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded border border-[var(--warm-border)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--warm-soft-text)]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <p className="mt-2 text-sm font-medium leading-relaxed text-[var(--text-primary)]">
                      {milestone.feedbackQuestion}
                    </p>
                    {milestone.feedbackConstraints && (
                      <p className="mt-1.5 text-xs text-[var(--warm-soft-text)]">
                        <span className="font-semibold">Constraints:</span> {milestone.feedbackConstraints}
                      </p>
                    )}
                  </div>
                )}

                {/* Contextual Feedback Thread */}
                <div className="mt-6 border-t border-[var(--border-hairline)] pt-4">
                  <h3 className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-muted)]">
                    <MessageCircle className="h-3.5 w-3.5" />
                    Feedback on {milestone.version} ({milestone.comments.length})
                  </h3>

                  {milestone.comments.length === 0 ? (
                    <p className="mt-2.5 text-xs text-[var(--text-subtle)]">
                      No feedback yet on {milestone.version}. Share a thoughtful suggestion or question below.
                    </p>
                  ) : (
                    <div className="mt-3 space-y-3">
                      {milestone.comments.map((cmt) => {
                        const catStyle = CATEGORY_STYLES[cmt.category];
                        const status = cmt.status || (cmt.incorporatedInVersion ? 'addressed' : 'open');
                        const isAddressedCurrent =
                          cmt.incorporatedInVersion === 'Addressed' ||
                          cmt.incorporatedInVersion === milestone.version;

                        return (
                          <div
                            key={cmt.id}
                            className={`rounded-lg border p-3.5 ${
                              status === 'addressed'
                                ? 'border-[var(--teal-border)] bg-[var(--teal-soft)]/50'
                                : 'border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)]'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="font-semibold text-[var(--text-primary)]">
                                  {cmt.authorName}
                                </span>
                                <span className="font-mono text-[11px] text-[var(--text-subtle)]">
                                  {cmt.authorHandle}
                                </span>
                                <span className="text-[var(--text-subtle)]">· {cmt.timestamp}</span>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${catStyle.className}`}
                                >
                                  {catStyle.label}
                                </span>

                                {status === 'open' && (
                                  <span className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
                                    Open
                                  </span>
                                )}
                                {status === 'addressed' && (
                                  <span className="inline-flex items-center gap-1 rounded-md bg-[var(--teal-primary)] px-2 py-0.5 text-[11px] font-medium text-[var(--teal-on-primary)]">
                                    <Check className="h-3 w-3" />
                                    {isAddressedCurrent || !cmt.incorporatedInVersion
                                      ? 'Addressed'
                                      : `Addressed in ${cmt.incorporatedInVersion}`}
                                  </span>
                                )}
                                {status === 'not-adopted' && (
                                  <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
                                    <XCircle className="h-3 w-3" />
                                    Not adopted
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Structured or Standard Feedback Body */}
                            {cmt.structured ? (
                              <div className="mt-2.5 space-y-1.5 text-sm">
                                {cmt.structured.worksWell && (
                                  <div>
                                    <span className="font-mono text-[11px] font-semibold uppercase text-[var(--teal-primary)]">
                                      Works well:{' '}
                                    </span>
                                    <span className="text-[var(--text-primary)]">{cmt.structured.worksWell}</span>
                                  </div>
                                )}
                                {cmt.structured.couldImprove && (
                                  <div>
                                    <span className="font-mono text-[11px] font-semibold uppercase text-[var(--warm-soft-text)]">
                                      Could improve:{' '}
                                    </span>
                                    <span className="text-[var(--text-primary)]">{cmt.structured.couldImprove}</span>
                                  </div>
                                )}
                                {cmt.structured.nextStep && (
                                  <div>
                                    <span className="font-mono text-[11px] font-semibold uppercase text-[var(--text-muted)]">
                                      Next step:{' '}
                                    </span>
                                    <span className="text-[var(--text-primary)]">{cmt.structured.nextStep}</span>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <p className="mt-2 text-sm leading-relaxed text-[var(--text-primary)]">
                                {cmt.body}
                              </p>
                            )}

                            {status === 'not-adopted' && cmt.statusNote && (
                              <p className="mt-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-muted)]">
                                <span className="font-semibold text-[var(--text-primary)]">Creator note:</span>{' '}
                                {cmt.statusNote}
                              </p>
                            )}

                            {/* Feedback Actions & Creator Traceability Controls */}
                            <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs">
                              <button
                                type="button"
                                onClick={() =>
                                  onToggleHelpfulComment(activeProject.id, milestone.id, cmt.id)
                                }
                                className={`inline-flex items-center gap-1 font-medium transition-colors ${
                                  cmt.isHelpfulByMe
                                    ? 'text-[var(--teal-primary)]'
                                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                                }`}
                              >
                                <ThumbsUp className="h-3.5 w-3.5" />
                                Helpful ({cmt.helpfulCount})
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  setReplyOpenFor(replyOpenFor === cmt.id ? null : cmt.id)
                                }
                                className="font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                              >
                                Reply
                              </button>

                              <span className="text-[var(--border-strong)]" aria-hidden="true">
                                |
                              </span>

                              <span
                                title="Creator status controls are enabled in demo mode so you can test the full feedback-to-revision workflow"
                                className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-subtle)] border border-[var(--border-hairline)]"
                              >
                                Demo controls
                              </span>

                              {status !== 'addressed' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onSetFeedbackStatus(
                                      activeProject.id,
                                      milestone.id,
                                      cmt.id,
                                      'addressed'
                                    )
                                  }
                                  className="font-medium text-[var(--teal-primary)] hover:underline"
                                >
                                  Mark addressed
                                </button>
                              )}
                              {status !== 'not-adopted' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setNotAdoptedOpenFor(
                                      notAdoptedOpenFor === cmt.id ? null : cmt.id
                                    )
                                  }
                                  className="font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                                >
                                  Not adopted
                                </button>
                              )}
                              {status !== 'open' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onSetFeedbackStatus(activeProject.id, milestone.id, cmt.id, 'open')
                                  }
                                  className="font-medium text-[var(--text-subtle)] hover:text-[var(--text-primary)]"
                                >
                                  Reopen
                                </button>
                              )}
                            </div>

                            {/* Optional explanation for Not Adopted */}
                            {notAdoptedOpenFor === cmt.id && (
                              <form
                                onSubmit={(e) => handleConfirmNotAdopted(e, milestone.id, cmt.id)}
                                className="mt-2.5 flex flex-col gap-2 sm:flex-row"
                              >
                                <input
                                  type="text"
                                  value={notAdoptedNotes[cmt.id] || ''}
                                  onChange={(e) =>
                                    setNotAdoptedNotes((prev) => ({
                                      ...prev,
                                      [cmt.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="Optional reason (e.g. Out of scope for v0.3)..."
                                  className={`${inputFieldClass} py-1.5 text-xs`}
                                />
                                <Button type="submit" variant="secondary" size="sm">
                                  Confirm
                                </Button>
                              </form>
                            )}

                            {/* Replies */}
                            {cmt.replies.length > 0 && (
                              <div className="mt-3 space-y-2 border-l-2 border-[var(--border-hairline)] pl-3">
                                {cmt.replies.map((rep) => (
                                  <div key={rep.id} className="text-xs">
                                    <span className="font-semibold text-[var(--text-primary)]">
                                      {rep.authorName}
                                    </span>{' '}
                                    <span className="font-mono text-[11px] text-[var(--text-subtle)]">
                                      {rep.authorHandle} · {rep.timestamp}
                                    </span>
                                    <p className="mt-0.5 text-[var(--text-muted)]">{rep.body}</p>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Inline Reply Form */}
                            {replyOpenFor === cmt.id && (
                              <form
                                onSubmit={(e) => handleSubmitReply(e, milestone.id, cmt.id)}
                                className="mt-3 flex gap-2"
                              >
                                <input
                                  type="text"
                                  value={replyDrafts[cmt.id] || ''}
                                  onChange={(e) =>
                                    setReplyDrafts((prev) => ({
                                      ...prev,
                                      [cmt.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="Write a reply..."
                                  className={`${inputFieldClass} py-1.5 text-xs`}
                                />
                                <Button type="submit" variant="primary" size="sm">
                                  Reply
                                </Button>
                              </form>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Add Contextual / Structured Feedback Form */}
                  <form
                    onSubmit={(e) => handleSubmitComment(e, milestone.id)}
                    className="mt-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-[var(--text-muted)]">
                          Add feedback on {milestone.version}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setStructuredOpenFor((prev) => ({
                              ...prev,
                              [milestone.id]: !prev[milestone.id],
                            }))
                          }
                          className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--teal-primary)] hover:border-[var(--teal-primary)]"
                        >
                          {isStructured ? 'Use Quick Note' : 'Use Structured Format'}
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {(['suggestion', 'critique', 'question', 'encouragement'] as FeedbackCategory[]).map(
                          (cat) => (
                            <button
                              key={cat}
                              type="button"
                              onClick={() =>
                                setCommentCategories((prev) => ({ ...prev, [milestone.id]: cat }))
                              }
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize transition-colors ${
                                selectedCat === cat
                                  ? 'bg-[var(--teal-primary)] text-[var(--teal-on-primary)]'
                                  : 'border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)]'
                              }`}
                            >
                              {cat}
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    {isStructured ? (
                      <div className="mt-3 space-y-2.5">
                        <input
                          type="text"
                          value={sDraft.worksWell}
                          onChange={(e) =>
                            setStructuredDrafts((prev) => ({
                              ...prev,
                              [milestone.id]: { ...sDraft, worksWell: e.target.value },
                            }))
                          }
                          placeholder="What works well?"
                          className={`${inputFieldClass} text-xs`}
                        />
                        <input
                          type="text"
                          value={sDraft.couldImprove}
                          onChange={(e) =>
                            setStructuredDrafts((prev) => ({
                              ...prev,
                              [milestone.id]: { ...sDraft, couldImprove: e.target.value },
                            }))
                          }
                          placeholder="What could improve?"
                          className={`${inputFieldClass} text-xs`}
                        />
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <input
                            type="text"
                            value={sDraft.nextStep}
                            onChange={(e) =>
                              setStructuredDrafts((prev) => ({
                                ...prev,
                                [milestone.id]: { ...sDraft, nextStep: e.target.value },
                              }))
                            }
                            placeholder="Suggested next step..."
                            className={`${inputFieldClass} text-xs`}
                          />
                          <Button
                            type="submit"
                            variant="primary"
                            size="sm"
                            disabled={
                              !sDraft.worksWell.trim() &&
                              !sDraft.couldImprove.trim() &&
                              !sDraft.nextStep.trim()
                            }
                          >
                            <Send className="h-3.5 w-3.5" />
                            Post Structured
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                        <input
                          type="text"
                          value={draft}
                          onChange={(e) =>
                            setCommentDrafts((prev) => ({
                              ...prev,
                              [milestone.id]: e.target.value,
                            }))
                          }
                          placeholder="Share specific, actionable feedback..."
                          className={inputFieldClass}
                        />
                        <Button type="submit" variant="primary" size="sm" disabled={!draft.trim()}>
                          <Send className="h-3.5 w-3.5" />
                          Post Feedback
                        </Button>
                      </div>
                    )}
                  </form>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
