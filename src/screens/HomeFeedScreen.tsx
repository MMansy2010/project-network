import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Check,
  GitCommitHorizontal,
  Globe,
  Heart,
  MessageCircle,
  MessageCircleQuestion,
  PenSquare,
  Search,
  UserPlus,
  X,
} from 'lucide-react';
import { AttachmentPreview } from '../components/AttachmentPreview';
import { StagePill } from '../components/StagePill';
import { Button, Eyebrow, inputFieldClass } from '../components/ui';
import type { Milestone, Project, UserProfile } from '../types';

interface HomeFeedScreenProps {
  projects: Project[];
  user: UserProfile;
  onOpenProject: (projectId: string, focusMilestoneId?: string) => void;
  onPublishForProject: (projectId?: string) => void;
  onEditInterests: () => void;
  onToggleEndorse: (projectId: string, milestoneId: string) => void;
  onToggleBookmark: (projectId: string) => void;
  onToggleFollow: (projectId: string) => void;
}

type FeedTab = 'all' | 'feedback' | 'revised' | 'interests';

interface FeedItem {
  project: Project;
  milestone: Milestone;
}

export const HomeFeedScreen: React.FC<HomeFeedScreenProps> = ({
  projects,
  user,
  onOpenProject,
  onPublishForProject,
  onEditInterests,
  onToggleEndorse,
  onToggleBookmark,
  onToggleFollow,
}) => {
  const [activeTab, setActiveTab] = useState<FeedTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedInstance, setSelectedInstance] = useState<string | null>(null);

  const allFeedItems: FeedItem[] = useMemo(() => {
    const items: FeedItem[] = [];
    for (const project of projects) {
      if (project.milestones.length === 0) continue;
      const latest = project.milestones[project.milestones.length - 1];
      items.push({ project, milestone: latest });
    }
    return items;
  }, [projects]);

  const categories = useMemo(() => {
    const cats = Array.from(new Set(projects.map((p) => p.category)));
    return ['All', ...cats];
  }, [projects]);

  const instances = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of projects) {
      map.set(p.authorInstance, (map.get(p.authorInstance) || 0) + 1);
    }
    return Array.from(map.entries());
  }, [projects]);

  const openFeedbackCount = useMemo(
    () => allFeedItems.filter((item) => Boolean(item.milestone.feedbackQuestion)).length,
    [allFeedItems]
  );

  const filteredItems = useMemo(() => {
    return allFeedItems.filter(({ project, milestone }) => {
      if (activeTab === 'feedback' && !milestone.feedbackQuestion) return false;
      if (activeTab === 'revised' && milestone.stage !== 'revised') return false;
      if (
        activeTab === 'interests' &&
        !user.interests.some(
          (i) =>
            i.toLowerCase() === project.category.toLowerCase() ||
            project.tags.some((t) => t.toLowerCase().includes(i.toLowerCase()))
        )
      ) {
        return false;
      }

      if (selectedCategory !== 'All' && project.category !== selectedCategory) return false;
      if (selectedInstance && project.authorInstance !== selectedInstance) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = [
          project.title,
          project.tagline,
          project.authorName,
          project.authorHandle,
          project.category,
          ...project.tags,
          milestone.title,
          milestone.summary,
          milestone.feedbackQuestion || '',
          milestone.feedbackConstraints || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [allFeedItems, activeTab, selectedCategory, selectedInstance, searchQuery, user.interests]);

  const clearAllFilters = () => {
    setActiveTab('all');
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedInstance(null);
  };

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
      {/* Main Feed Column */}
      <div className="space-y-6 lg:col-span-8">
        {/* Editorial Feed Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Eyebrow className="text-[var(--teal-primary)]">Federated Stream</Eyebrow>
            <h1 className="mt-1 font-serif text-3xl font-medium text-[var(--text-primary)] sm:text-4xl">
              Projects in Progress
            </h1>
            <p className="mt-1.5 text-sm text-[var(--text-muted)]">
              Milestones, open critique questions, and revision notes from independent makers.
            </p>
          </div>
          <Button
            type="button"
            variant="teal-soft"
            size="sm"
            onClick={() => onPublishForProject(undefined)}
            className="self-start sm:self-auto"
          >
            <PenSquare className="h-3.5 w-3.5" />
            New Project or Update
          </Button>
        </div>

        {/* Feed Tabs */}
        <div className="flex flex-wrap items-center gap-1 border-b border-[var(--border-hairline)] pb-px sm:gap-2">
          {[
            { id: 'all' as FeedTab, label: 'All Updates' },
            { id: 'feedback' as FeedTab, label: 'Open Feedback', badge: openFeedbackCount },
            { id: 'revised' as FeedTab, label: 'Revised & Learned' },
            { id: 'interests' as FeedTab, label: 'For Your Interests' },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-2.5 py-2 text-xs font-medium transition-colors sm:gap-2 sm:px-3 sm:py-2.5 sm:text-sm ${
                  active
                    ? 'border-[var(--teal-primary)] text-[var(--teal-soft-text)]'
                    : 'border-transparent text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
                {tab.badge !== undefined && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[11px] ${
                      active
                        ? 'bg-[var(--warm-soft)] text-[var(--warm-soft-text)] ring-1 ring-[var(--warm-border)]'
                        : 'bg-[var(--bg-surface-elevated)] text-[var(--text-muted)]'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Search & Discipline Filter */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-subtle)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search projects, feedback questions, tags, or makers..."
              className={`${inputFieldClass} pl-10 pr-9`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--text-subtle)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Filter by discipline"
            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--teal-primary)]"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'All' ? 'All Disciplines' : cat}
              </option>
            ))}
          </select>
        </div>

        {/* Active Federated Node Filter */}
        {selectedInstance && (
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <span>Filtered by community node:</span>
            <button
              type="button"
              onClick={() => setSelectedInstance(null)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--teal-border)] bg-[var(--teal-soft)] px-2.5 py-1 font-mono text-[var(--teal-soft-text)]"
            >
              <Globe className="h-3 w-3" />
              {selectedInstance}
              <X className="h-3 w-3" />
            </button>
          </div>
        )}

        {/* Feed Entries */}
        {filteredItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-10 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--bg-surface-elevated)] text-[var(--text-muted)]">
              <Search className="h-5 w-5" />
            </div>
            <h3 className="mt-3 font-serif text-xl font-medium text-[var(--text-primary)]">
              No matching updates right now
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--text-muted)]">
              Try clearing your search or discipline filter, or start a new project in this space.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <Button type="button" variant="secondary" onClick={clearAllFilters}>
                Clear all filters
              </Button>
              <Button type="button" variant="primary" onClick={() => onPublishForProject(undefined)}>
                Start a Project
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredItems.map(({ project, milestone }) => {
              const isRevised = milestone.stage === 'revised';
              const isFeedbackRequest = Boolean(milestone.feedbackQuestion) && !isRevised;

              const cardAccentClass = isRevised
                ? 'border-[var(--border-hairline)] border-l-[3px] border-l-[var(--teal-primary)]'
                : isFeedbackRequest
                ? 'border-[var(--border-hairline)] border-l-[3px] border-l-[var(--warm-accent)]'
                : 'border-[var(--border-hairline)]';

              return (
                <article
                  key={milestone.id}
                  className={`rounded-xl border bg-[var(--bg-surface)] p-5 transition-colors hover:border-[var(--border-strong)] sm:p-7 ${cardAccentClass}`}
                >
                  {/* Author Byline + Version / Stage */}
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-muted)]">
                        <span className="font-semibold text-[var(--text-primary)]">{project.authorName}</span>
                        <span className="font-mono text-[11px] text-[var(--text-subtle)]">
                          {project.authorHandle}@{project.authorInstance}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{milestone.createdAt}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenProject(project.id, milestone.id)}
                        className="group mt-1.5 block text-left"
                      >
                        <h2 className="font-serif text-xl font-medium text-[var(--text-primary)] transition-colors group-hover:text-[var(--teal-primary)] sm:text-[24px]">
                          {project.title}
                        </h2>
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-2 py-0.5 font-mono text-xs font-medium text-[var(--text-primary)]">
                        {milestone.version}
                      </span>
                      <StagePill stage={milestone.stage} revisionOfVersion={milestone.revisionOfVersion} />
                    </div>
                  </div>

                  {/* Milestone Content */}
                  <div className="mt-3.5">
                    <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">{milestone.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-muted)]">{milestone.summary}</p>
                  </div>

                  {/* Rich Visual / Code Attachments */}
                  {milestone.attachments.length > 0 && (
                    <div className="mt-4 space-y-3">
                      {milestone.attachments.map((att) => (
                        <AttachmentPreview key={att.id} attachment={att} compact />
                      ))}
                    </div>
                  )}

                  {/* Revised & Learned Block */}
                  {isRevised && (milestone.whatChanged?.length || milestone.whatWasLearned) && (
                    <div className="mt-5 rounded-lg border border-[var(--teal-border)] bg-[var(--teal-soft)] p-4">
                      <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--teal-soft-text)]">
                        <GitCommitHorizontal className="h-3.5 w-3.5 text-[var(--teal-primary)]" />
                        What Changed &amp; What Was Learned
                      </div>
                      {milestone.whatChanged && milestone.whatChanged.length > 0 && (
                        <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-[var(--text-primary)]">
                          {milestone.whatChanged.map((change, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--teal-primary)]" />
                              <span>{change}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {milestone.whatWasLearned && (
                        <blockquote className="mt-3 border-l-2 border-[var(--teal-primary)] pl-3 font-serif text-[15px] italic leading-relaxed text-[var(--text-primary)]">
                          “{milestone.whatWasLearned}”
                        </blockquote>
                      )}
                    </div>
                  )}

                  {/* Structured Open Feedback Request Callout */}
                  {milestone.feedbackQuestion && (
                    <div className="mt-5 rounded-lg border border-[var(--warm-border)] bg-[var(--warm-soft)] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--warm-soft-text)]">
                          <MessageCircleQuestion className="h-3.5 w-3.5 text-[var(--warm-accent)]" />
                          Review Request
                        </span>
                        {milestone.feedbackFocusTags && milestone.feedbackFocusTags.length > 0 && (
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
                      <div className="mt-3">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => onOpenProject(project.id, milestone.id)}
                          className="text-[var(--teal-soft-text)] hover:border-[var(--teal-primary)]"
                        >
                          <MessageCircle className="h-3.5 w-3.5 text-[var(--teal-primary)]" />
                          Answer &amp; View Thread ({milestone.comments.length})
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Editorial Card Footer */}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-3.5">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onToggleEndorse(project.id, milestone.id)}
                        aria-pressed={Boolean(milestone.isEndorsedByMe)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          milestone.isEndorsedByMe
                            ? 'bg-[var(--teal-soft)] text-[var(--teal-soft-text)]'
                            : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <Heart
                          className={`h-3.5 w-3.5 ${
                            milestone.isEndorsedByMe
                              ? 'fill-[var(--teal-primary)] text-[var(--teal-primary)]'
                              : ''
                          }`}
                        />
                        <span>{milestone.endorsements}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleFollow(project.id)}
                        aria-pressed={Boolean(project.isFollowing)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          project.isFollowing
                            ? 'bg-[var(--bg-surface-elevated)] text-[var(--text-primary)]'
                            : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {project.isFollowing ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[var(--teal-primary)]" />
                            Following
                          </>
                        ) : (
                          <>
                            <UserPlus className="h-3.5 w-3.5" />
                            Follow ({project.followersCount})
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleBookmark(project.id)}
                        aria-label="Bookmark project"
                        aria-pressed={Boolean(project.isBookmarked)}
                        className={`inline-flex items-center rounded-lg p-1.5 text-xs transition-colors ${
                          project.isBookmarked
                            ? 'bg-[var(--teal-soft)] text-[var(--teal-primary)]'
                            : 'text-[var(--text-subtle)] hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <Bookmark
                          className={`h-3.5 w-3.5 ${project.isBookmarked ? 'fill-[var(--teal-primary)]' : ''}`}
                        />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenProject(project.id, milestone.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--teal-primary)] transition-colors hover:text-[var(--teal-hover)]"
                    >
                      Progress Timeline ({project.milestones.length}{' '}
                      {project.milestones.length === 1 ? 'version' : 'versions'})
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Right Discovery Sidebar */}
      <aside className="space-y-6 lg:col-span-4">
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <Eyebrow className="text-[var(--teal-primary)]">How Threadwork Works</Eyebrow>
          <h3 className="mt-1 font-serif text-xl font-medium text-[var(--text-primary)]">
            The Progress Loop
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
            Every project evolves through structured milestones, focused critique, and honest revision notes.
          </p>
          <ol className="mt-4 space-y-2 text-xs text-[var(--text-primary)]">
            {[
              'Create a project',
              'Publish a milestone update',
              'Ask a specific feedback question',
              'Receive contextual feedback',
              'Publish a revised version',
              'Show what changed & what was learned',
            ].map((step, i) => (
              <li key={step} className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--teal-soft)] font-mono text-[10px] font-semibold text-[var(--teal-soft-text)]">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => onPublishForProject(undefined)}
            className="mt-5 w-full"
          >
            <PenSquare className="h-3.5 w-3.5" />
            Share a Milestone
          </Button>
        </div>

        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between">
            <Eyebrow>Your Interests</Eyebrow>
            <button
              type="button"
              onClick={onEditInterests}
              className="text-xs font-medium text-[var(--teal-primary)] hover:text-[var(--teal-hover)]"
            >
              Edit
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {user.interests.map((interest) => (
              <button
                key={interest}
                type="button"
                onClick={() => {
                  setActiveTab('interests');
                  setSearchQuery(interest);
                }}
                className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-2.5 py-1 text-xs text-[var(--text-primary)] transition-colors hover:border-[var(--teal-primary)] hover:bg-[var(--teal-soft)] hover:text-[var(--teal-soft-text)]"
              >
                {interest}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <Eyebrow>Federated Nodes</Eyebrow>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Filter updates by community instance.
          </p>
          <div className="mt-3 space-y-1">
            {instances.map(([inst, count]) => {
              const active = selectedInstance === inst;
              return (
                <button
                  key={inst}
                  type="button"
                  onClick={() => setSelectedInstance(active ? null : inst)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                    active
                      ? 'bg-[var(--teal-soft)] font-medium text-[var(--teal-soft-text)]'
                      : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)]'
                  }`}
                >
                  <span className="flex items-center gap-2 font-mono">
                    <Globe className="h-3.5 w-3.5 text-[var(--teal-primary)]" />
                    {inst}
                  </span>
                  <span className="font-mono text-[11px] text-[var(--text-subtle)]">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>
    </div>
  );
};
