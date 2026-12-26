import React, { useMemo, useState } from 'react';
import {
  Check,
  Code2,
  GitCommitHorizontal,
  Image as ImageIcon,
  Link2,
  MessageCircleQuestion,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import { AttachmentPreview } from '../components/AttachmentPreview';
import { StagePill } from '../components/StagePill';
import { Button, Eyebrow, inputFieldClass } from '../components/ui';
import { INTEREST_OPTIONS } from '../data/sampleData';
import type { Attachment, AttachmentType, Milestone, MilestoneStage, Project, UserProfile } from '../types';

interface PublishUpdateScreenProps {
  projects: Project[];
  user: UserProfile;
  preselectedProjectId: string | null;
  onPublish: (payload: {
    newProject?: Omit<Project, 'id' | 'milestones'>;
    targetProjectId?: string;
    milestone: Omit<Milestone, 'id' | 'projectId'>;
  }) => void;
  onCancel: () => void;
}

const FOCUS_TAG_SUGGESTIONS = [
  'UX Trade-off',
  'Architecture',
  'Readability',
  'Power Budget',
  'Craft & Material',
  'Accessibility',
];

function suggestNextVersion(project?: Project): string {
  if (!project || project.milestones.length === 0) return 'v0.1';
  const latest = project.currentVersion;
  const match = /^v(\d+)\.(\d+)$/.exec(latest);
  if (!match) return 'v0.2';
  return `v${match[1]}.${Number(match[2]) + 1}`;
}

export const PublishUpdateScreen: React.FC<PublishUpdateScreenProps> = ({
  projects,
  user,
  preselectedProjectId,
  onPublish,
  onCancel,
}) => {
  const [mode, setMode] = useState<'existing' | 'new'>(
    preselectedProjectId ? 'existing' : projects.length > 0 ? 'existing' : 'new'
  );
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    preselectedProjectId || projects[0]?.id || ''
  );

  // New project fields
  const [newTitle, setNewTitle] = useState('');
  const [newTagline, setNewTagline] = useState('');
  const [newCategory, setNewCategory] = useState(INTEREST_OPTIONS[0]);
  const [newTagsText, setNewTagsText] = useState('Prototype, Open Source');

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId),
    [projects, selectedProjectId]
  );

  // Milestone fields
  const [version, setVersion] = useState(() =>
    mode === 'new' ? 'v0.1' : suggestNextVersion(selectedProject)
  );
  const [stage, setStage] = useState<MilestoneStage>('feedback-requested');
  const [milestoneTitle, setMilestoneTitle] = useState('');
  const [summary, setSummary] = useState('');

  // Structured feedback request fields
  const [feedbackQuestion, setFeedbackQuestion] = useState('');
  const [feedbackFocusTags, setFeedbackFocusTags] = useState<string[]>(['UX Trade-off']);
  const [feedbackConstraints, setFeedbackConstraints] = useState('');

  // Revision fields (Steps 5 & 6 + Feedback Traceability)
  const [revisionOfVersion, setRevisionOfVersion] = useState(() => {
    if (mode === 'new' || !selectedProject) return '';
    return selectedProject.milestones[selectedProject.milestones.length - 1]?.version || '';
  });
  const [whatChanged, setWhatChanged] = useState<string[]>(['']);
  const [whatWasLearned, setWhatWasLearned] = useState('');
  const [influencedByCommentIds, setInfluencedByCommentIds] = useState<string[]>([]);

  // Attachments builder
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [attMode, setAttMode] = useState<AttachmentType | null>(null);
  const [attTitle, setAttTitle] = useState('');
  const [attSubtitle, setAttSubtitle] = useState('');
  const [attCode, setAttCode] = useState('');
  const [attUrl, setAttUrl] = useState('');

  const [error, setError] = useState<string | null>(null);

  const priorFeedbackItems = useMemo(() => {
    if (mode !== 'existing' || !selectedProject) return [];
    return selectedProject.milestones.flatMap((m) =>
      m.comments.map((c) => ({ ...c, milestoneVersion: m.version }))
    );
  }, [mode, selectedProject]);

  const handleModeChange = (nextMode: 'existing' | 'new') => {
    setMode(nextMode);
    setInfluencedByCommentIds([]);
    if (nextMode === 'new') {
      setVersion('v0.1');
      setRevisionOfVersion('');
    } else if (selectedProject) {
      setVersion(suggestNextVersion(selectedProject));
      const prev = selectedProject.milestones[selectedProject.milestones.length - 1];
      setRevisionOfVersion(prev?.version || '');
    }
  };

  const handleProjectChange = (projectId: string) => {
    setSelectedProjectId(projectId);
    setInfluencedByCommentIds([]);
    const proj = projects.find((p) => p.id === projectId);
    if (proj) {
      setVersion(suggestNextVersion(proj));
      const prev = proj.milestones[proj.milestones.length - 1];
      setRevisionOfVersion(prev?.version || '');
    }
  };

  const toggleFocusTag = (tag: string) => {
    setFeedbackFocusTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const toggleInfluencedComment = (commentId: string) => {
    setInfluencedByCommentIds((prev) =>
      prev.includes(commentId) ? prev.filter((id) => id !== commentId) : [...prev, commentId]
    );
  };

  const handleAddAttachment = () => {
    if (!attMode || !attTitle.trim()) return;
    const newAtt: Attachment = {
      id: `att-${Date.now()}`,
      type: attMode,
      title: attTitle.trim(),
      subtitle: attSubtitle.trim() || undefined,
      codeSnippet: attMode === 'code' ? attCode : undefined,
      language: attMode === 'code' ? 'typescript' : undefined,
      url: attMode === 'link' ? attUrl.trim() || 'https://threadwork.pub' : undefined,
      visualVariant: attMode === 'image' || attMode === 'sketch' ? 'custom' : undefined,
    };
    setAttachments((prev) => [...prev, newAtt]);
    setAttMode(null);
    setAttTitle('');
    setAttSubtitle('');
    setAttCode('');
    setAttUrl('');
  };

  const handleChangeBullet = (index: number, value: string) => {
    setWhatChanged((prev) => prev.map((item, i) => (i === index ? value : item)));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'new' && (!newTitle.trim() || !newTagline.trim())) {
      setError('Please provide a project title and short tagline.');
      return;
    }
    if (!milestoneTitle.trim() || !summary.trim()) {
      setError('Please enter a milestone title and description.');
      return;
    }
    if (stage === 'feedback-requested' && !feedbackQuestion.trim()) {
      setError('When requesting feedback, include what specifically you want reviewed.');
      return;
    }

    const cleanedChanges = whatChanged.map((c) => c.trim()).filter(Boolean);

    const milestonePayload: Omit<Milestone, 'id' | 'projectId'> = {
      version: version.trim() || 'v0.1',
      title: milestoneTitle.trim(),
      summary: summary.trim(),
      createdAt: 'Just now',
      stage,
      feedbackQuestion: feedbackQuestion.trim() || undefined,
      feedbackFocusTags: feedbackQuestion.trim() ? feedbackFocusTags : undefined,
      feedbackConstraints:
        feedbackQuestion.trim() && feedbackConstraints.trim()
          ? feedbackConstraints.trim()
          : undefined,
      attachments,
      comments: [],
      revisionOfVersion: stage === 'revised' ? revisionOfVersion || undefined : undefined,
      influencedByCommentIds:
        stage === 'revised' && influencedByCommentIds.length > 0
          ? influencedByCommentIds
          : undefined,
      whatChanged: stage === 'revised' && cleanedChanges.length > 0 ? cleanedChanges : undefined,
      whatWasLearned: stage === 'revised' && whatWasLearned.trim() ? whatWasLearned.trim() : undefined,
      endorsements: 1,
      isEndorsedByMe: true,
    };

    if (mode === 'new') {
      const tags = newTagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      onPublish({
        newProject: {
          title: newTitle.trim(),
          tagline: newTagline.trim(),
          description: newTagline.trim(),
          authorName: user.name,
          authorHandle: user.handle,
          authorInstance: user.instance,
          authorRole: user.bio || 'Independent Maker',
          category: newCategory,
          tags: tags.length > 0 ? tags : [newCategory],
          status:
            stage === 'revised'
              ? 'revised'
              : stage === 'feedback-requested'
              ? 'seeking-feedback'
              : 'in-progress',
          currentVersion: milestonePayload.version,
          startedAt: 'Today',
          updatedAt: 'Just now',
          followersCount: 1,
          isFollowing: true,
          isBookmarked: false,
        },
        milestone: milestonePayload,
      });
    } else {
      onPublish({
        targetProjectId: selectedProjectId,
        milestone: milestonePayload,
      });
    }
  };

  return (
    <div className="space-y-8">
      {/* Publish Studio Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-hairline)] pb-6 sm:flex-row sm:items-end">
        <div>
          <Eyebrow className="text-[var(--teal-primary)]">Publish Studio</Eyebrow>
          <h1 className="mt-1 font-serif text-3xl font-medium text-[var(--text-primary)] sm:text-4xl">
            Share a Milestone Update
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-muted)]">
            Document where your work stands, attach artifacts, and ask a focused question—or capture what you learned in a revision.
          </p>
        </div>
        <Button type="button" variant="secondary" size="sm" onClick={onCancel} className="self-start">
          Cancel
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Composer Column */}
        <div className="space-y-8 lg:col-span-7">
          {/* 01. Project */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <Eyebrow>01 · Project</Eyebrow>
                <h2 className="mt-0.5 font-serif text-2xl font-medium text-[var(--text-primary)]">
                  Which project is this for?
                </h2>
              </div>

              <div className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => handleModeChange('existing')}
                  className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                    mode === 'existing'
                      ? 'bg-[var(--teal-soft)] text-[var(--teal-soft-text)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  Existing Project
                </button>
                <button
                  type="button"
                  onClick={() => handleModeChange('new')}
                  className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                    mode === 'new'
                      ? 'bg-[var(--teal-soft)] text-[var(--teal-soft-text)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  + New Project
                </button>
              </div>
            </div>

            {mode === 'existing' ? (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
                  Select Project
                </label>
                <select
                  value={selectedProjectId}
                  onChange={(e) => handleProjectChange(e.target.value)}
                  className={inputFieldClass}
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.currentVersion} · {p.authorHandle})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="space-y-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                    Project Title
                  </label>
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. Pocket Field-Recording Tagging App"
                    className={inputFieldClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                    One-line Tagline
                  </label>
                  <input
                    type="text"
                    value={newTagline}
                    onChange={(e) => setNewTagline(e.target.value)}
                    placeholder="What are you building and why?"
                    className={inputFieldClass}
                  />
                </div>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                      Discipline
                    </label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      className={inputFieldClass}
                    >
                      {INTEREST_OPTIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                      Tags (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={newTagsText}
                      onChange={(e) => setNewTagsText(e.target.value)}
                      className={inputFieldClass}
                    />
                  </div>
                </div>
              </div>
            )}
          </section>

          <hr className="border-[var(--border-hairline)]" />

          {/* 02. Milestone & Stage */}
          <section className="space-y-4">
            <div>
              <Eyebrow>02 · Stage &amp; Summary</Eyebrow>
              <h2 className="mt-0.5 font-serif text-2xl font-medium text-[var(--text-primary)]">
                What did you build or test?
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { id: 'exploration' as MilestoneStage, label: 'Exploration' },
                { id: 'prototype' as MilestoneStage, label: 'Prototype' },
                { id: 'feedback-requested' as MilestoneStage, label: 'Ask Feedback' },
                { id: 'revised' as MilestoneStage, label: 'Revised Version' },
              ].map((s) => {
                const active = stage === s.id;
                const activeStyle =
                  s.id === 'feedback-requested'
                    ? 'border-[var(--warm-accent)] bg-[var(--warm-soft)] text-[var(--warm-soft-text)]'
                    : s.id === 'revised'
                    ? 'border-[var(--teal-primary)] bg-[var(--teal-soft)] text-[var(--teal-soft-text)]'
                    : 'border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)]';
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setStage(s.id)}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                      active
                        ? activeStyle
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">Version</label>
                <input
                  type="text"
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  placeholder="v0.2"
                  className={`${inputFieldClass} font-mono`}
                />
              </div>
              <div className="sm:col-span-3">
                <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                  Milestone Headline
                </label>
                <input
                  type="text"
                  value={milestoneTitle}
                  onChange={(e) => setMilestoneTitle(e.target.value)}
                  placeholder="e.g. Replaced polling loop with adaptive pressure wake"
                  className={inputFieldClass}
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                Milestone Notes
              </label>
              <textarea
                rows={4}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Describe what works, what feels rough, and any constraints you discovered..."
                className={`${inputFieldClass} leading-relaxed`}
              />
            </div>

            {/* Revision & Learning Notes + Influencing Feedback */}
            {stage === 'revised' && (
              <div className="space-y-4 rounded-xl border border-[var(--teal-border)] border-l-[3px] border-l-[var(--teal-primary)] bg-[var(--teal-soft)] p-4 sm:p-5">
                <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--teal-soft-text)]">
                  <GitCommitHorizontal className="h-4 w-4 text-[var(--teal-primary)]" />
                  Revision &amp; Learning Notes
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-primary)]">
                    Revises Earlier Version
                  </label>
                  <input
                    type="text"
                    value={revisionOfVersion}
                    onChange={(e) => setRevisionOfVersion(e.target.value)}
                    placeholder="e.g. v0.2"
                    className={`${inputFieldClass} w-36 font-mono text-xs`}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--text-primary)]">
                    What Changed?
                  </label>
                  <div className="space-y-2">
                    {whatChanged.map((item, idx) => (
                      <div key={idx} className="flex gap-2">
                        <input
                          type="text"
                          value={item}
                          onChange={(e) => handleChangeBullet(idx, e.target.value)}
                          placeholder={`Change #${idx + 1} (e.g. Switched to append-only JSONL log)`}
                          className={inputFieldClass}
                        />
                        {whatChanged.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setWhatChanged((prev) => prev.filter((_, i) => i !== idx))}
                            aria-label="Remove change item"
                            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-[var(--text-subtle)] hover:text-[var(--danger-text)]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => setWhatChanged((prev) => [...prev, ''])}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--teal-soft-text)] hover:underline"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add another change
                    </button>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-primary)]">
                    What Was Learned?
                  </label>
                  <textarea
                    rows={3}
                    value={whatWasLearned}
                    onChange={(e) => setWhatWasLearned(e.target.value)}
                    placeholder="What assumption changed after peer feedback or testing?"
                    className={inputFieldClass}
                  />
                </div>

                {/* Feedback-to-Revision Traceability Selector */}
                {priorFeedbackItems.length > 0 && (
                  <div className="border-t border-[var(--teal-border)] pt-3.5">
                    <div className="text-xs font-semibold text-[var(--text-primary)]">
                      Which peer feedback influenced this revision?
                    </div>
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                      Selected items will be marked “Addressed in {version || 'this revision'}” on the timeline.
                    </p>
                    <div className="mt-2.5 space-y-2">
                      {priorFeedbackItems.map((cmt) => {
                        const checked = influencedByCommentIds.includes(cmt.id);
                        return (
                          <button
                            key={cmt.id}
                            type="button"
                            onClick={() => toggleInfluencedComment(cmt.id)}
                            aria-pressed={checked}
                            className={`flex w-full items-start gap-2.5 rounded-lg border p-2.5 text-left text-xs transition-colors ${
                              checked
                                ? 'border-[var(--teal-primary)] bg-[var(--bg-surface)]'
                                : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]/75 hover:border-[var(--border-strong)]'
                            }`}
                          >
                            <span
                              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                checked
                                  ? 'border-[var(--teal-primary)] bg-[var(--teal-primary)] text-[var(--teal-on-primary)]'
                                  : 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
                              }`}
                            >
                              {checked && <Check className="h-2.5 w-2.5" />}
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-semibold text-[var(--text-primary)]">
                                  {cmt.authorName}
                                </span>
                                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                                  on {cmt.milestoneVersion}
                                </span>
                              </div>
                              <p className="mt-0.5 line-clamp-2 text-[var(--text-muted)]">{cmt.body}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          <hr className="border-[var(--border-hairline)]" />

          {/* 03. Attachments */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <Eyebrow>03 · Artifacts</Eyebrow>
                <h2 className="mt-0.5 font-serif text-2xl font-medium text-[var(--text-primary)]">
                  Attach context
                </h2>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Button type="button" variant="secondary" size="sm" onClick={() => setAttMode('image')}>
                  <ImageIcon className="h-3.5 w-3.5 text-[var(--teal-primary)]" />
                  Visual / Sketch
                </Button>
                <Button type="button" variant="secondary" size="sm" onClick={() => setAttMode('code')}>
                  <Code2 className="h-3.5 w-3.5 text-[var(--teal-primary)]" />
                  Code Snippet
                </Button>
                <Button type="button" variant="secondary" size="sm" onClick={() => setAttMode('link')}>
                  <Link2 className="h-3.5 w-3.5 text-[var(--teal-primary)]" />
                  Reference Link
                </Button>
              </div>
            </div>

            {attMode && (
              <div className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-primary)]">
                  <span>
                    Add {attMode === 'code' ? 'Code Snippet' : attMode === 'link' ? 'Reference Link' : 'Visual Artifact'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAttMode(null)}
                    className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    Close
                  </button>
                </div>
                <input
                  type="text"
                  value={attTitle}
                  onChange={(e) => setAttTitle(e.target.value)}
                  placeholder={attMode === 'code' ? 'Filename (e.g. scheduler.ts)' : 'Artifact title'}
                  className={inputFieldClass}
                />
                <input
                  type="text"
                  value={attSubtitle}
                  onChange={(e) => setAttSubtitle(e.target.value)}
                  placeholder="Short caption or context (optional)"
                  className={inputFieldClass}
                />
                {attMode === 'code' && (
                  <textarea
                    rows={3}
                    value={attCode}
                    onChange={(e) => setAttCode(e.target.value)}
                    placeholder="Paste code snippet..."
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[#11171C] p-3 font-mono text-xs text-[#F1F3F1]"
                  />
                )}
                {attMode === 'link' && (
                  <input
                    type="url"
                    value={attUrl}
                    onChange={(e) => setAttUrl(e.target.value)}
                    placeholder="https://..."
                    className={inputFieldClass}
                  />
                )}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  {!attTitle.trim() ? (
                    <span className="text-xs text-[var(--text-muted)]">
                      Enter an artifact title above to attach.
                    </span>
                  ) : (
                    <span className="text-xs text-[var(--teal-primary)]">Ready to attach</span>
                  )}
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={handleAddAttachment}
                    disabled={!attTitle.trim()}
                  >
                    Attach to Milestone
                  </Button>
                </div>
              </div>
            )}

            {attachments.length === 0 && !attMode ? (
              <p className="text-xs text-[var(--text-muted)]">
                No attachments yet. Add a sketch, code snippet, or link to give peers concrete context.
              </p>
            ) : (
              <div className="space-y-3">
                {attachments.map((att) => (
                  <div key={att.id} className="relative">
                    <AttachmentPreview attachment={att} compact />
                    <button
                      type="button"
                      onClick={() => setAttachments((prev) => prev.filter((a) => a.id !== att.id))}
                      aria-label="Remove attachment"
                      className="absolute right-2 top-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-muted)] hover:text-[var(--danger-text)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <hr className="border-[var(--border-hairline)]" />

          {/* 04. Structured Feedback Request */}
          <section className="space-y-3.5">
            <div className="flex items-center gap-2">
              <MessageCircleQuestion className="h-5 w-5 text-[var(--warm-accent)]" />
              <div>
                <Eyebrow>04 · Structured Review Request</Eyebrow>
                <h2 className="mt-0.5 font-serif text-2xl font-medium text-[var(--text-primary)]">
                  What specifically do you want reviewed?
                </h2>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                Review Question
              </label>
              <textarea
                rows={2}
                value={feedbackQuestion}
                onChange={(e) => setFeedbackQuestion(e.target.value)}
                placeholder="e.g. Should I prioritize offline barcode scanning or a simpler 4-digit member lookup?"
                className={inputFieldClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
                What kind of feedback would help?
              </label>
              <div className="flex flex-wrap gap-1.5">
                {FOCUS_TAG_SUGGESTIONS.map((tag) => {
                  const active = feedbackFocusTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleFocusTag(tag)}
                      className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                        active
                          ? 'border border-[var(--warm-border)] bg-[var(--warm-soft)] text-[var(--warm-soft-text)]'
                          : 'border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-muted)]">
                Constraints or context <span className="text-[var(--text-subtle)]">(optional)</span>
              </label>
              <input
                type="text"
                value={feedbackConstraints}
                onChange={(e) => setFeedbackConstraints(e.target.value)}
                placeholder="e.g. Must work offline on a 5-year-old phone with dusty gloves"
                className={inputFieldClass}
              />
            </div>
          </section>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-[var(--danger-border)] bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger-text)]"
            >
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[var(--border-hairline)] pt-5">
            <Button type="button" variant="secondary" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              <Send className="h-4 w-4" />
              Publish Milestone
            </Button>
          </div>
        </div>

        {/* Live Feed Preview Column */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 space-y-3">
            <Eyebrow>Live Feed Card Preview</Eyebrow>
            <div
              className={`rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6 ${
                stage === 'revised'
                  ? 'border-l-[3px] border-l-[var(--teal-primary)]'
                  : feedbackQuestion.trim()
                  ? 'border-l-[3px] border-l-[var(--warm-accent)]'
                  : ''
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-xs text-[var(--text-muted)]">
                    <span className="font-semibold text-[var(--text-primary)]">{user.name}</span>{' '}
                    <span className="font-mono text-[11px] text-[var(--text-subtle)]">
                      {user.handle}@{user.instance}
                    </span>
                  </div>
                  <div className="mt-1 font-serif text-xl font-medium text-[var(--text-primary)]">
                    {mode === 'new'
                      ? newTitle || 'Your New Project Title'
                      : selectedProject?.title || 'Project Title'}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-2 py-0.5 font-mono text-xs text-[var(--text-primary)]">
                    {version || 'v0.1'}
                  </span>
                  <StagePill stage={stage} revisionOfVersion={revisionOfVersion || undefined} />
                </div>
              </div>

              <div className="mt-3">
                <div className="text-sm font-semibold text-[var(--text-primary)]">
                  {milestoneTitle || 'Milestone headline appears here'}
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-muted)]">
                  {summary || 'Your milestone summary and context will appear here for peers to read.'}
                </p>
              </div>

              {attachments.length > 0 && (
                <div className="mt-3 space-y-2">
                  {attachments.map((att) => (
                    <AttachmentPreview key={att.id} attachment={att} compact />
                  ))}
                </div>
              )}

              {stage === 'revised' && (whatChanged.some((c) => c.trim()) || whatWasLearned.trim()) && (
                <div className="mt-4 rounded-lg border border-[var(--teal-border)] bg-[var(--teal-soft)] p-3.5 text-xs text-[var(--text-primary)]">
                  <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--teal-soft-text)]">
                    Revision &amp; Learning
                  </div>
                  {whatChanged.filter((c) => c.trim()).length > 0 && (
                    <ul className="mt-2 list-disc space-y-1 pl-4">
                      {whatChanged
                        .filter((c) => c.trim())
                        .map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                    </ul>
                  )}
                  {whatWasLearned.trim() && (
                    <blockquote className="mt-2.5 border-l-2 border-[var(--teal-primary)] pl-2.5 font-serif text-sm italic text-[var(--text-primary)]">
                      “{whatWasLearned.trim()}”
                    </blockquote>
                  )}
                </div>
              )}

              {feedbackQuestion.trim() && (
                <div className="mt-4 rounded-lg border border-[var(--warm-border)] bg-[var(--warm-soft)] p-3.5">
                  <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--warm-soft-text)]">
                    Review Request
                  </div>
                  <p className="mt-1 text-sm font-medium text-[var(--text-primary)]">{feedbackQuestion}</p>
                  {feedbackConstraints.trim() && (
                    <p className="mt-1 text-xs text-[var(--warm-soft-text)]">
                      <span className="font-semibold">Constraints:</span> {feedbackConstraints.trim()}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
};
