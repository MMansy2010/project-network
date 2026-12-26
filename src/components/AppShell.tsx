import React from 'react';
import {
  BotMessageSquare,
  Compass,
  FolderGit2,
  Globe,
  Monitor,
  Moon,
  PenSquare,
  RotateCcw,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import type { Screen, ThemePreference, UserProfile } from '../types';

interface AppShellProps {
  currentScreen: Screen;
  onNavigate: (screen: Screen) => void;
  user: UserProfile;
  theme: ThemePreference;
  onChangeTheme: (next: ThemePreference) => void;
  onResetDemo: () => void;
  toastMessage: string | null;
  children: React.ReactNode;
}

const THEME_OPTIONS: { id: ThemePreference; label: string; icon: React.ReactNode }[] = [
  { id: 'light', label: 'Light', icon: <Sun className="h-3.5 w-3.5" /> },
  { id: 'dark', label: 'Dark', icon: <Moon className="h-3.5 w-3.5" /> },
  { id: 'system', label: 'System', icon: <Monitor className="h-3.5 w-3.5" /> },
];

export const AppShell: React.FC<AppShellProps> = ({
  currentScreen,
  onNavigate,
  user,
  theme,
  onChangeTheme,
  onResetDemo,
  toastMessage,
  children,
}) => {
  const navItems: { id: Screen; label: string; shortLabel: string; icon: React.ReactNode }[] = [
    {
      id: 'feed',
      label: 'Home Feed',
      shortLabel: 'Feed',
      icon: <Compass className="h-4 w-4" />,
    },
    {
      id: 'project',
      label: 'Project Progress',
      shortLabel: 'Progress',
      icon: <FolderGit2 className="h-4 w-4" />,
    },
    {
      id: 'publish',
      label: 'Publish Update',
      shortLabel: 'Publish',
      icon: <PenSquare className="h-4 w-4" />,
    },
    {
      id: 'ai',
      label: 'AI Companion',
      shortLabel: 'AI',
      icon: <BotMessageSquare className="h-4 w-4" />,
    },
    {
      id: 'onboarding',
      label: 'Interests',
      shortLabel: 'Interests',
      icon: <SlidersHorizontal className="h-4 w-4" />,
    },
  ];

  const cycleThemeMobile = () => {
    const order: ThemePreference[] = ['light', 'dark', 'system'];
    const next = order[(order.indexOf(theme) + 1) % order.length];
    onChangeTheme(next);
  };

  const currentThemeIcon =
    theme === 'dark' ? (
      <Moon className="h-4 w-4" />
    ) : theme === 'system' ? (
      <Monitor className="h-4 w-4" />
    ) : (
      <Sun className="h-4 w-4" />
    );

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] pb-24 md:pb-16">
      {/* Editorial Masthead */}
      <header
        className="sticky top-0 z-30 border-b border-[var(--border-hairline)] backdrop-blur-sm"
        style={{ backgroundColor: 'var(--bg-header)' }}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          {/* Brand + Federated Instance */}
          <button
            type="button"
            onClick={() => onNavigate('feed')}
            className="group flex min-w-0 items-center gap-2.5 text-left"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--teal-primary)] text-[var(--teal-on-primary)] transition-colors group-hover:bg-[var(--teal-hover)]">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M5 12h5m0 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0zm6 0h3" strokeLinecap="round" />
                <path d="M5 6.5h14M5 17.5h10" strokeLinecap="round" opacity="0.6" />
              </svg>
            </div>
            <div className="min-w-0">
              <span className="font-serif text-[20px] font-medium tracking-tight text-[var(--text-primary)] sm:text-[21px]">
                Threadwork
              </span>
              <span className="hidden items-center gap-1 font-mono text-[11px] text-[var(--text-muted)] sm:flex">
                <Globe className="h-3 w-3 text-[var(--teal-primary)]" />
                {user.instance}
              </span>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
            {navItems
              .filter((item) => item.id !== 'publish')
              .map((item) => {
                const active = currentScreen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[var(--teal-soft)] text-[var(--teal-soft-text)]'
                        : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {item.icon}
                    {item.label}
                  </button>
                );
              })}
          </nav>

          {/* Right Actions: Theme Selector + Reset Demo + Publish */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Desktop Light / Dark / System Segmented Control */}
            <div
              role="group"
              aria-label="Theme mode"
              className="hidden items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 lg:inline-flex"
            >
              {THEME_OPTIONS.map((opt) => {
                const active = theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeTheme(opt.id)}
                    aria-pressed={active}
                    title={`${opt.label} theme`}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                      active
                        ? 'bg-[var(--teal-soft)] text-[var(--teal-soft-text)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {opt.icon}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Compact Theme Toggle for < lg */}
            <button
              type="button"
              onClick={cycleThemeMobile}
              aria-label={`Theme: ${theme}. Click to switch`}
              title={`Theme: ${theme} (click to cycle Light / Dark / System)`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 text-xs font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] lg:hidden"
            >
              {currentThemeIcon}
            </button>

            <button
              type="button"
              onClick={onResetDemo}
              aria-label="Reset demo data"
              title="Reset sample data & onboarding"
              className="inline-flex items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] sm:hidden"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onResetDemo}
              title="Reset sample data & onboarding"
              className="hidden items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] sm:inline-flex"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Demo
            </button>

            <button
              type="button"
              onClick={() => onNavigate('publish')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors sm:px-3.5 sm:text-sm ${
                currentScreen === 'publish'
                  ? 'bg-[var(--teal-hover)] text-[var(--teal-on-primary)] ring-2 ring-[var(--focus-ring)]'
                  : 'bg-[var(--teal-primary)] text-[var(--teal-on-primary)] hover:bg-[var(--teal-hover)]'
              }`}
            >
              <PenSquare className="h-4 w-4" />
              <span className="hidden sm:inline">Publish Update</span>
              <span className="sm:hidden">Publish</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-9">{children}</main>

      {/* Mobile Bottom Navigation */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-hairline)] backdrop-blur-md md:hidden"
        style={{ backgroundColor: 'var(--bg-nav-mobile)' }}
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-5">
          {navItems.map((item) => {
            const active = currentScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
                  active ? 'text-[var(--teal-primary)]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span
                  className={
                    active
                      ? 'rounded-full bg-[var(--teal-soft)] px-3 py-0.5 text-[var(--teal-soft-text)]'
                      : 'px-3 py-0.5'
                  }
                >
                  {item.icon}
                </span>
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-4 right-4 z-50 flex justify-end sm:left-auto md:bottom-6 md:right-6"
        >
          <div
            className="flex max-w-full items-center gap-2.5 rounded-lg border border-[var(--teal-border)] px-4 py-2.5 text-sm font-medium sm:max-w-md"
            style={{ backgroundColor: 'var(--toast-bg)', color: 'var(--toast-text)' }}
          >
            <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--teal-primary)]" />
            <span className="break-words">{toastMessage}</span>
          </div>
        </div>
      )}
    </div>
  );
};
