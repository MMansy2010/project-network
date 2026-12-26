import React, { useState } from 'react';
import { ArrowRight, Check, Globe, Plus } from 'lucide-react';
import { Button, Eyebrow, inputFieldClass } from '../components/ui';
import { GOAL_OPTIONS, INTEREST_OPTIONS, SKILL_OPTIONS } from '../data/sampleData';
import type { UserProfile } from '../types';

interface OnboardingScreenProps {
  user: UserProfile;
  onSaveProfile: (updated: UserProfile) => void;
  onSkipToFeed: () => void;
}

const INSTANCE_OPTIONS = [
  'makers.threadwork.pub',
  'devlog.cafe',
  'type.coop',
  'hardware.social',
  'craft.town',
  'civic.tools',
];

const LOOP_STEPS = [
  { num: '01', label: 'Create', sub: 'Start a project' },
  { num: '02', label: 'Milestone', sub: 'Share raw progress' },
  { num: '03', label: 'Question', sub: 'Ask for critique' },
  { num: '04', label: 'Feedback', sub: 'Get peer notes' },
  { num: '05', label: 'Revise', sub: 'Ship next version' },
  { num: '06', label: 'Learn', sub: 'Document why' },
];

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  user,
  onSaveProfile,
  onSkipToFeed,
}) => {
  const [name, setName] = useState(user.name);
  const [handle, setHandle] = useState(user.handle);
  const [instance, setInstance] = useState(user.instance);
  const [bio, setBio] = useState(user.bio);
  const [interests, setInterests] = useState<string[]>(user.interests);
  const [skills, setSkills] = useState<string[]>(user.skills);
  const [goals, setGoals] = useState<string[]>(user.goals);
  const [customInterest, setCustomInterest] = useState('');
  const [error, setError] = useState<string | null>(null);

  const toggleItem = (setList: React.Dispatch<React.SetStateAction<string[]>>, item: string) => {
    setError(null);
    setList((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]));
  };

  const handleAddCustomInterest = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customInterest.trim();
    if (!trimmed) return;
    if (!interests.includes(trimmed)) {
      setInterests((prev) => [...prev, trimmed]);
    }
    setCustomInterest('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter your display name.');
      return;
    }
    if (interests.length === 0) {
      setError('Select at least one interest so we can tailor your Home Feed.');
      return;
    }

    const formattedHandle = handle.trim().startsWith('@') ? handle.trim() : `@${handle.trim() || 'maker'}`;
    onSaveProfile({
      name: name.trim(),
      handle: formattedHandle,
      instance,
      bio: bio.trim(),
      interests,
      skills,
      goals,
      onboarded: true,
    });
  };

  return (
    <div className="space-y-10">
      {/* Editorial Welcome & Visual Progress Loop */}
      <section className="border-b border-[var(--border-hairline)] pb-8">
        <div className="max-w-3xl">
          <Eyebrow className="text-[var(--teal-primary)]">
            Federated · Works in Progress · Peer Learning
          </Eyebrow>
          <h1 className="mt-3 font-serif text-3xl font-medium leading-[1.15] text-[var(--text-primary)] sm:text-[42px]">
            Turn unfinished ideas into better projects, together.
          </h1>
          <p className="mt-3.5 text-base leading-relaxed text-[var(--text-muted)]">
            Threadwork is a calm home for independent makers, students, and developers. Every project
            moves through a six-step <span className="font-medium text-[var(--text-primary)]">Progress Loop</span>—so
            you get honest critique before committing to the wrong direction.
          </p>
        </div>

        {/* Connected 6-step Progress Loop Strip */}
        <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {LOOP_STEPS.map((step, idx) => (
            <div
              key={step.num}
              className={`relative rounded-lg border px-3.5 py-3 ${
                idx === 2
                  ? 'border-[var(--warm-border)] bg-[var(--warm-soft)]'
                  : idx >= 4
                  ? 'border-[var(--teal-border)] bg-[var(--teal-soft)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`font-mono text-[11px] font-semibold ${
                    idx === 2
                      ? 'text-[var(--warm-soft-text)]'
                      : idx >= 4
                      ? 'text-[var(--teal-soft-text)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  {step.num}
                </span>
                {idx < LOOP_STEPS.length - 1 && (
                  <span className="hidden font-mono text-[11px] text-[var(--text-subtle)] lg:inline">→</span>
                )}
              </div>
              <div className="mt-1 text-sm font-semibold text-[var(--text-primary)]">{step.label}</div>
              <div className="text-xs text-[var(--text-muted)]">{step.sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Lightweight Setup Form + Sticky Maker Preview */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-8">
          {/* Step 1: Identity */}
          <section className="space-y-4">
            <div>
              <Eyebrow>01 · Federated Identity</Eyebrow>
              <h2 className="mt-1 font-serif text-2xl font-medium text-[var(--text-primary)]">
                How you appear across communities
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
                  Display Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className={inputFieldClass}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">Handle</label>
                <input
                  type="text"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  placeholder="@alex"
                  className={`${inputFieldClass} font-mono`}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
                  Home Instance
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {INSTANCE_OPTIONS.map((inst) => {
                    const selected = instance === inst;
                    return (
                      <button
                        key={inst}
                        type="button"
                        onClick={() => setInstance(inst)}
                        className={`flex items-center gap-2 rounded-lg border px-3 py-2 font-mono text-xs transition-colors ${
                          selected
                            ? 'border-[var(--teal-primary)] bg-[var(--teal-soft)] font-medium text-[var(--teal-soft-text)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <Globe className="h-3.5 w-3.5 shrink-0 text-[var(--teal-primary)]" />
                        <span className="truncate">{inst}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
                  Short Bio <span className="text-[var(--text-subtle)]">(optional)</span>
                </label>
                <input
                  type="text"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="What are you tinkering with?"
                  className={inputFieldClass}
                />
              </div>
            </div>
          </section>

          <hr className="border-[var(--border-hairline)]" />

          {/* Step 2: Interests */}
          <section className="space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <Eyebrow>02 · Feed Topics</Eyebrow>
                <h2 className="mt-1 font-serif text-2xl font-medium text-[var(--text-primary)]">
                  What do you want to follow?
                </h2>
              </div>
              <span className="font-mono text-xs text-[var(--text-muted)]">{interests.length} selected</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {Array.from(new Set([...INTEREST_OPTIONS, ...interests])).map((item) => {
                const selected = interests.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleItem(setInterests, item)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
                      selected
                        ? 'border-[var(--teal-primary)] bg-[var(--teal-primary)] font-medium text-[var(--teal-on-primary)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-elevated)]'
                    }`}
                  >
                    {selected && <Check className="h-3.5 w-3.5" />}
                    {item}
                  </button>
                );
              })}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={customInterest}
                onChange={(e) => setCustomInterest(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddCustomInterest(e);
                }}
                placeholder="Add another topic (e.g. Bookbinding, Audio DSP)..."
                className={inputFieldClass}
              />
              <Button type="button" variant="secondary" onClick={handleAddCustomInterest}>
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </div>
          </section>

          <hr className="border-[var(--border-hairline)]" />

          {/* Step 3: Skills & Goals */}
          <section className="space-y-6">
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <Eyebrow>03 · Peer Feedback</Eyebrow>
                  <h2 className="mt-1 font-serif text-2xl font-medium text-[var(--text-primary)]">
                    Skills you can share &amp; your goals
                  </h2>
                </div>
                <span className="font-mono text-xs text-[var(--text-muted)]">{skills.length} skills</span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {SKILL_OPTIONS.map((skill) => {
                  const selected = skills.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => toggleItem(setSkills, skill)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        selected
                          ? 'border-[var(--teal-border)] bg-[var(--teal-soft)] text-[var(--teal-soft-text)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {selected && <Check className="h-3.5 w-3.5 text-[var(--teal-primary)]" />}
                      {skill}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {GOAL_OPTIONS.map((goal) => {
                const selected = goals.includes(goal.title);
                return (
                  <button
                    key={goal.id}
                    type="button"
                    onClick={() => toggleItem(setGoals, goal.title)}
                    className={`rounded-xl border p-4 text-left transition-colors ${
                      selected
                        ? 'border-[var(--teal-primary)] bg-[var(--teal-soft)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold text-[var(--text-primary)]">{goal.title}</span>
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? 'border-[var(--teal-primary)] bg-[var(--teal-primary)] text-[var(--teal-on-primary)]'
                            : 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
                        }`}
                      >
                        {selected && <Check className="h-2.5 w-2.5" />}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">{goal.description}</p>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Sticky Maker Card Preview */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 space-y-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
            <Eyebrow>Your Maker Card</Eyebrow>
            <div className="border-b border-[var(--border-hairline)] pb-4">
              <div className="font-serif text-2xl font-medium text-[var(--text-primary)]">
                {name || 'Unnamed Maker'}
              </div>
              <div className="mt-1 font-mono text-xs text-[var(--teal-primary)]">
                {(handle.startsWith('@') ? handle : `@${handle}`) || '@maker'}@{instance}
              </div>
              {bio && <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-muted)]">{bio}</p>}
            </div>

            <div>
              <div className="text-xs font-medium text-[var(--text-muted)]">
                Following ({interests.length})
              </div>
              {interests.length === 0 ? (
                <p className="mt-1.5 text-xs text-[var(--warm-soft-text)]">
                  Pick at least one topic to personalize your Home Feed.
                </p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {interests.map((item) => (
                    <span
                      key={item}
                      className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-2 py-0.5 text-xs text-[var(--text-primary)]"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {skills.length > 0 && (
              <div>
                <div className="text-xs font-medium text-[var(--text-muted)]">
                  Can help with ({skills.length})
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {skills.map((s) => (
                    <span
                      key={s}
                      className="rounded-md bg-[var(--teal-soft)] px-2 py-0.5 text-xs text-[var(--teal-soft-text)]"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-[var(--danger-border)] bg-[var(--danger-soft)] px-3 py-2 text-xs text-[var(--danger-text)]"
              >
                {error}
              </div>
            )}

            <div className="space-y-2.5 pt-1">
              <Button type="submit" variant="primary" className="w-full py-2.5">
                Save &amp; Open Home Feed
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button type="button" variant="secondary" onClick={onSkipToFeed} className="w-full text-xs">
                Browse feed without saving
              </Button>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
};
