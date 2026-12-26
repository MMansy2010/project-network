import { useEffect, useMemo, useState } from 'react';
import {
  buildProjectContext,
  DEFAULT_CONTEXT_CATEGORIES,
  getEnabledCategoryLabels,
} from './ai/contextBuilder';
import { PROVIDER_CATALOG, prototypeAITransport } from './ai/providers';
import type {
  AIChatMode,
  AIConnectionStatus,
  AIContextCategories,
  AIConversation,
  AIMessage,
  AIProjectPermission,
  AIProviderId,
} from './ai/types';
import { AICompanionDrawer } from './components/AICompanionDrawer';
import { AppShell } from './components/AppShell';
import { DEFAULT_USER_PROFILE, INITIAL_PROJECTS } from './data/sampleData';
import { AICompanionScreen } from './screens/AICompanionScreen';
import { HomeFeedScreen } from './screens/HomeFeedScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { ProjectProgressScreen } from './screens/ProjectProgressScreen';
import { PublishUpdateScreen } from './screens/PublishUpdateScreen';
import type {
  FeedbackCategory,
  FeedbackStatus,
  Milestone,
  Project,
  Screen,
  StructuredFeedbackBody,
  ThemePreference,
  UserProfile,
} from './types';

const STORAGE_KEY_PROJECTS = 'threadwork_demo_projects_v1';
const STORAGE_KEY_USER = 'threadwork_demo_user_v1';
const STORAGE_KEY_THEME = 'threadwork_theme_v1';

function applyThemeToDocument(pref: ThemePreference) {
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = pref === 'dark' || (pref === 'system' && prefersDark);
  document.documentElement.classList.toggle('dark', isDark);
}

export function App() {
  const [theme, setTheme] = useState<ThemePreference>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_THEME);
      if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
      return 'light';
    } catch {
      return 'light';
    }
  });

  const [user, setUser] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_USER);
      return saved ? JSON.parse(saved) : DEFAULT_USER_PROFILE;
    } catch {
      return DEFAULT_USER_PROFILE;
    }
  });

  const [projects, setProjects] = useState<Project[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PROJECTS);
      return saved ? JSON.parse(saved) : INITIAL_PROJECTS;
    } catch {
      return INITIAL_PROJECTS;
    }
  });

  const [currentScreen, setCurrentScreen] = useState<Screen>(() =>
    user.onboarded ? 'feed' : 'onboarding'
  );
  const [activeProjectId, setActiveProjectId] = useState<string>(
    projects[0]?.id || 'proj-eink-weather'
  );
  const [focusMilestoneId, setFocusMilestoneId] = useState<string | null>(null);
  const [publishPreselectId, setPublishPreselectId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // AI Companion state (keys stay in memory only; never persisted or logged)
  const [aiProviderId, setAiProviderId] = useState<AIProviderId>('demo');
  const [aiModelId, setAiModelId] = useState<string>(PROVIDER_CATALOG.demo.models[0].id);
  const [aiSessionKey, setAiSessionKey] = useState<string>('');
  const [allowExperimentalBrowserDirect, setAllowExperimentalBrowserDirect] = useState(false);
  const [aiConnectionStatus, setAiConnectionStatus] = useState<AIConnectionStatus>('connected');
  const [aiConnectionMessage, setAiConnectionMessage] = useState<string | null>(
    'Demo Mode ready (local simulation, no API key required).'
  );
  const [aiMode, setAiMode] = useState<AIChatMode>('general');
  const [aiProjectId, setAiProjectId] = useState<string>(projects[0]?.id || 'proj-eink-weather');
  const [aiPermissions, setAiPermissions] = useState<Record<string, AIProjectPermission>>({});
  const [aiConversations, setAiConversations] = useState<AIConversation[]>([
    {
      id: 'conv-initial',
      title: 'General Brainstorm',
      mode: 'general',
      updatedAt: 'Just now',
      messages: [],
    },
  ]);
  const [activeConversationId, setActiveConversationId] = useState<string>('conv-initial');
  const [aiSending, setAiSending] = useState(false);
  const [aiSendError, setAiSendError] = useState<string | null>(null);

  useEffect(() => {
    applyThemeToDocument(theme);
    try {
      localStorage.setItem(STORAGE_KEY_THEME, theme);
    } catch {
      // Ignore storage errors
    }

    if (theme !== 'system' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyThemeToDocument('system');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user));
    } catch {
      // Ignore storage errors
    }
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PROJECTS, JSON.stringify(projects));
    } catch {
      // Ignore storage errors
    }
  }, [projects]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const navigate = (screen: Screen) => {
    if (screen !== 'publish') {
      setPublishPreselectId(null);
    }
    if (screen !== 'project') {
      setFocusMilestoneId(null);
    }
    setCurrentScreen(screen);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveProfile = (updated: UserProfile) => {
    setUser(updated);
    showToast('Interests & profile saved');
    navigate('feed');
  };

  const handleOpenProject = (projectId: string, milestoneId?: string) => {
    setActiveProjectId(projectId);
    setFocusMilestoneId(milestoneId || null);
    setCurrentScreen('project');
    if (!milestoneId) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePublishForProject = (projectId?: string) => {
    setPublishPreselectId(projectId || null);
    setCurrentScreen('publish');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePublish = (payload: {
    newProject?: Omit<Project, 'id' | 'milestones'>;
    targetProjectId?: string;
    milestone: Omit<Milestone, 'id' | 'projectId'>;
  }) => {
    if (payload.newProject) {
      const newProjId = `proj-${Date.now()}`;
      const newMilestone: Milestone = {
        ...payload.milestone,
        id: `ms-${Date.now()}`,
        projectId: newProjId,
      };
      const created: Project = {
        ...payload.newProject,
        id: newProjId,
        milestones: [newMilestone],
      };
      setProjects((prev) => [created, ...prev]);
      setActiveProjectId(newProjId);
      setPublishPreselectId(null);
      showToast(`Created "${created.title}" (${newMilestone.version})`);
      navigate('project');
      return;
    }

    if (payload.targetProjectId) {
      const msId = `ms-${Date.now()}`;
      const newMilestone: Milestone = {
        ...payload.milestone,
        id: msId,
        projectId: payload.targetProjectId,
      };
      const influencedIds = new Set(newMilestone.influencedByCommentIds || []);

      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== payload.targetProjectId) return p;

          // Mark any feedback items selected as influencing this revision as addressed
          const updatedMilestones = p.milestones.map((m) => ({
            ...m,
            comments: m.comments.map((c) =>
              influencedIds.has(c.id)
                ? {
                    ...c,
                    status: 'addressed' as FeedbackStatus,
                    incorporatedInVersion: newMilestone.version,
                  }
                : c
            ),
          }));

          return {
            ...p,
            currentVersion: newMilestone.version,
            updatedAt: 'Just now',
            status:
              newMilestone.stage === 'revised'
                ? 'revised'
                : newMilestone.stage === 'feedback-requested'
                ? 'seeking-feedback'
                : 'in-progress',
            milestones: [...updatedMilestones, newMilestone],
          };
        })
      );
      setActiveProjectId(payload.targetProjectId);
      setPublishPreselectId(null);
      showToast(`Published ${newMilestone.version} milestone`);
      navigate('project');
    }
  };

  const handleToggleEndorse = (projectId: string, milestoneId: string) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          milestones: p.milestones.map((m) => {
            if (m.id !== milestoneId) return m;
            const next = !m.isEndorsedByMe;
            return {
              ...m,
              isEndorsedByMe: next,
              endorsements: m.endorsements + (next ? 1 : -1),
            };
          }),
        };
      })
    );
  };

  const handleToggleFollow = (projectId: string) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        const next = !p.isFollowing;
        return {
          ...p,
          isFollowing: next,
          followersCount: p.followersCount + (next ? 1 : -1),
        };
      })
    );
  };

  const handleToggleBookmark = (projectId: string) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        const next = !p.isBookmarked;
        showToast(next ? 'Saved project to your list' : 'Removed from saved');
        return { ...p, isBookmarked: next };
      })
    );
  };

  const handleAddComment = (
    projectId: string,
    milestoneId: string,
    body: string,
    category: FeedbackCategory,
    structured?: StructuredFeedbackBody
  ) => {
    const newComment = {
      id: `cmt-${Date.now()}`,
      authorName: user.name,
      authorHandle: `${user.handle}@${user.instance}`,
      authorRole: user.bio || 'Peer Maker',
      timestamp: 'Just now',
      body,
      structured,
      category,
      status: 'open' as FeedbackStatus,
      helpfulCount: 0,
      replies: [],
    };
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          milestones: p.milestones.map((m) =>
            m.id === milestoneId ? { ...m, comments: [...m.comments, newComment] } : m
          ),
        };
      })
    );
    showToast('Feedback posted to milestone');
  };

  const handleAddReply = (
    projectId: string,
    milestoneId: string,
    commentId: string,
    body: string
  ) => {
    const newReply = {
      id: `rep-${Date.now()}`,
      authorName: user.name,
      authorHandle: `${user.handle}@${user.instance}`,
      timestamp: 'Just now',
      body,
    };
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          milestones: p.milestones.map((m) => {
            if (m.id !== milestoneId) return m;
            return {
              ...m,
              comments: m.comments.map((c) =>
                c.id === commentId ? { ...c, replies: [...c.replies, newReply] } : c
              ),
            };
          }),
        };
      })
    );
    showToast('Reply added');
  };

  const handleToggleHelpfulComment = (
    projectId: string,
    milestoneId: string,
    commentId: string
  ) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          milestones: p.milestones.map((m) => {
            if (m.id !== milestoneId) return m;
            return {
              ...m,
              comments: m.comments.map((c) => {
                if (c.id !== commentId) return c;
                const next = !c.isHelpfulByMe;
                return {
                  ...c,
                  isHelpfulByMe: next,
                  helpfulCount: c.helpfulCount + (next ? 1 : -1),
                };
              }),
            };
          }),
        };
      })
    );
  };

  const handleSetFeedbackStatus = (
    projectId: string,
    milestoneId: string,
    commentId: string,
    status: FeedbackStatus,
    statusNote?: string
  ) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          milestones: p.milestones.map((m) => {
            if (m.id !== milestoneId) return m;
            return {
              ...m,
              comments: m.comments.map((c) => {
                if (c.id !== commentId) return c;
                if (status === 'open') {
                  return {
                    ...c,
                    status: 'open',
                    statusNote: undefined,
                    incorporatedInVersion: undefined,
                  };
                }
                if (status === 'addressed') {
                  return {
                    ...c,
                    status: 'addressed',
                    statusNote: undefined,
                    incorporatedInVersion:
                      p.currentVersion === m.version ? 'Addressed' : p.currentVersion,
                  };
                }
                return {
                  ...c,
                  status: 'not-adopted',
                  statusNote: statusNote?.trim() || undefined,
                  incorporatedInVersion: undefined,
                };
              }),
            };
          }),
        };
      })
    );
    showToast(
      status === 'addressed'
        ? 'Feedback marked as addressed'
        : status === 'not-adopted'
        ? 'Feedback marked as not adopted'
        : 'Feedback reopened'
    );
  };

  // Reset Demo preserves the user's explicit theme preference!
  const handleResetDemo = () => {
    localStorage.removeItem(STORAGE_KEY_PROJECTS);
    localStorage.removeItem(STORAGE_KEY_USER);
    setProjects(INITIAL_PROJECTS);
    setUser(DEFAULT_USER_PROFILE);
    setActiveProjectId(INITIAL_PROJECTS[0].id);
    setAiProjectId(INITIAL_PROJECTS[0].id);
    setAiSessionKey('');
    setAiPermissions({});
    setAiConversations([
      {
        id: 'conv-reset',
        title: 'General Brainstorm',
        mode: 'general',
        updatedAt: 'Just now',
        messages: [],
      },
    ]);
    setActiveConversationId('conv-reset');
    setCurrentScreen('onboarding');
    showToast('Demo data reset (theme preserved)');
  };

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || projects[0],
    [projects, activeProjectId]
  );

  const activeConversation = useMemo(
    () => aiConversations.find((c) => c.id === activeConversationId) || aiConversations[0],
    [aiConversations, activeConversationId]
  );

  const currentPermission: AIProjectPermission = useMemo(
    () =>
      aiPermissions[aiProjectId] || {
        projectId: aiProjectId,
        granted: false,
        categories: { ...DEFAULT_CONTEXT_CATEGORIES },
      },
    [aiPermissions, aiProjectId]
  );

  const handleChangeAIProvider = (nextId: AIProviderId) => {
    setAiProviderId(nextId);
    setAiModelId(PROVIDER_CATALOG[nextId].models[0].id);
    setAiSessionKey('');
    setAllowExperimentalBrowserDirect(false);
    setAiSendError(null);
    if (nextId === 'demo') {
      setAiConnectionStatus('connected');
      setAiConnectionMessage('Demo Mode ready (local simulation, no API key required).');
    } else if (nextId === 'openai' || nextId === 'anthropic') {
      setAiConnectionStatus('backend-required');
      setAiConnectionMessage('Requires a server-side backend proxy. Direct browser calls are disabled.');
    } else {
      setAiConnectionStatus('idle');
      setAiConnectionMessage('Experimental direct-browser mode is off by default.');
    }
  };

  const handleTestAIConnection = async () => {
    setAiConnectionStatus('testing');
    setAiConnectionMessage('Testing connection...');
    const result = await prototypeAITransport.testConnection({
      providerId: aiProviderId,
      modelId: aiModelId,
      apiKey: aiSessionKey,
      allowExperimentalBrowserDirect,
    });
    setAiConnectionStatus(result.status);
    setAiConnectionMessage(result.message);
  };

  const handleGrantProjectPermission = (projectId: string) => {
    setAiPermissions((prev) => ({
      ...prev,
      [projectId]: {
        projectId,
        granted: true,
        categories: prev[projectId]?.categories || { ...DEFAULT_CONTEXT_CATEGORIES },
      },
    }));
    showToast('Read-only project context enabled for AI Companion');
  };

  const handleToggleProjectCategory = (
    projectId: string,
    category: keyof AIContextCategories
  ) => {
    setAiPermissions((prev) => {
      const current = prev[projectId] || {
        projectId,
        granted: true,
        categories: { ...DEFAULT_CONTEXT_CATEGORIES },
      };
      return {
        ...prev,
        [projectId]: {
          ...current,
          categories: {
            ...current.categories,
            [category]: !current.categories[category],
          },
        },
      };
    });
  };

  const handleRevokeProjectPermission = (projectId: string) => {
    // 1. Revoke permission & reset categories
    setAiPermissions((prev) => ({
      ...prev,
      [projectId]: {
        projectId,
        granted: false,
        categories: { ...DEFAULT_CONTEXT_CATEGORIES },
      },
    }));

    // 2. Purge all project-grounded messages for this project from active conversation state
    setAiConversations((prev) =>
      prev.map((conv) => {
        const hadProjectContext =
          conv.projectId === projectId ||
          conv.messages.some((m) => m.projectId === projectId);
        if (!hadProjectContext) return conv;

        const cleaned = conv.messages.filter((m) => m.projectId !== projectId);
        return {
          ...conv,
          projectId: undefined,
          messages: [
            ...cleaned,
            {
              id: `sys-${Date.now()}`,
              role: 'system-notice',
              content:
                'Project context permission revoked. All project-grounded messages were removed from active conversation state.',
              timestamp: 'Just now',
              providerId: aiProviderId,
              modelId: aiModelId,
              isSimulated: aiProviderId === 'demo',
              mode: 'project',
            },
          ],
        };
      })
    );
    showToast('Project context revoked and cleared from AI state');
  };

  const handleNewAIConversation = () => {
    const newId = `conv-${Date.now()}`;
    const newConv: AIConversation = {
      id: newId,
      title: aiMode === 'project' ? 'Project Discussion' : 'General Brainstorm',
      mode: aiMode,
      projectId: aiMode === 'project' ? aiProjectId : undefined,
      updatedAt: 'Just now',
      messages: [],
    };
    setAiConversations((prev) => [newConv, ...prev]);
    setActiveConversationId(newId);
    setAiSendError(null);
  };

  const handleDeleteAIConversation = (id: string) => {
    setAiConversations((prev) => {
      const remaining = prev.filter((c) => c.id !== id);
      if (remaining.length === 0) {
        const fallback: AIConversation = {
          id: `conv-${Date.now()}`,
          title: 'General Brainstorm',
          mode: 'general',
          updatedAt: 'Just now',
          messages: [],
        };
        setActiveConversationId(fallback.id);
        return [fallback];
      }
      if (activeConversationId === id) {
        setActiveConversationId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleSendAIMessage = async (prompt: string) => {
    setAiSendError(null);
    const targetProject =
      aiMode === 'project' ? projects.find((p) => p.id === aiProjectId) : undefined;
    const projectContextText =
      aiMode === 'project'
        ? buildProjectContext(
            targetProject,
            currentPermission.granted,
            currentPermission.categories
          )
        : null;

    if (aiMode === 'project' && !projectContextText) {
      setAiSendError('Grant project context permission and select at least one category first.');
      return;
    }

    const sharedCats =
      aiMode === 'project' ? getEnabledCategoryLabels(currentPermission.categories) : undefined;

    const userMsg: AIMessage = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      content: prompt,
      timestamp: 'Just now',
      providerId: aiProviderId,
      modelId: aiModelId,
      isSimulated: aiProviderId === 'demo',
      mode: aiMode,
      projectId: aiMode === 'project' ? aiProjectId : undefined,
      sharedCategories: sharedCats,
    };

    const convId = activeConversation.id;
    const historySnapshot = activeConversation.messages
      .filter((m) => {
        if (m.role === 'system-notice') return false;
        if (aiMode === 'general') return m.mode === 'general';
        return m.mode === 'project' && m.projectId === aiProjectId;
      })
      .map((m) => ({
        role: m.role,
        content: m.content,
      }));

    setAiConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? {
              ...c,
              title:
                c.messages.length === 0
                  ? prompt.slice(0, 36) + (prompt.length > 36 ? '...' : '')
                  : c.title,
              mode: aiMode,
              projectId: aiMode === 'project' ? aiProjectId : c.projectId,
              updatedAt: 'Just now',
              messages: [...c.messages, userMsg],
            }
          : c
      )
    );

    setAiSending(true);
    try {
      const response = await prototypeAITransport.sendMessage({
        providerId: aiProviderId,
        modelId: aiModelId,
        mode: aiMode,
        userPrompt: prompt,
        history: historySnapshot,
        systemInstruction:
          'You are the Project Network / Threadwork AI Companion. Help makers brainstorm, summarize peer feedback, plan milestones, and draft updates concisely. Never pretend to be a human peer.',
        projectContextText,
        apiKey: aiSessionKey,
        allowExperimentalBrowserDirect,
      });

      const assistantMsg: AIMessage = {
        id: `msg-a-${Date.now()}`,
        role: 'assistant',
        content: response.content,
        timestamp: 'Just now',
        providerId: aiProviderId,
        modelId: aiModelId,
        isSimulated: response.isSimulated,
        mode: aiMode,
        projectId: aiMode === 'project' ? aiProjectId : undefined,
        sharedCategories: sharedCats,
      };

      setAiConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? { ...c, updatedAt: 'Just now', messages: [...c.messages, assistantMsg] }
            : c
        )
      );
    } catch (err) {
      setAiSendError(err instanceof Error ? err.message : 'Failed to reach AI provider.');
    } finally {
      setAiSending(false);
    }
  };

  const aiWorkspaceProps = {
    projects,
    mode: aiMode,
    onChangeMode: (nextMode: AIChatMode) => {
      setAiMode(nextMode);
      setAiSendError(null);
    },
    selectedProjectId: aiProjectId,
    onSelectProject: (id: string) => {
      setAiProjectId(id);
      setAiSendError(null);
    },
    permission: currentPermission,
    onGrantPermission: handleGrantProjectPermission,
    onToggleCategory: handleToggleProjectCategory,
    onRevokePermission: handleRevokeProjectPermission,
    conversations: aiConversations,
    activeConversation,
    onSelectConversation: (id: string) => setActiveConversationId(id),
    onNewConversation: handleNewAIConversation,
    onDeleteConversation: handleDeleteAIConversation,
    providerId: aiProviderId,
    modelId: aiModelId,
    apiKey: aiSessionKey,
    allowExperimentalBrowserDirect,
    connectionStatus: aiConnectionStatus,
    connectionMessage: aiConnectionMessage,
    isSending: aiSending,
    sendError: aiSendError,
    onChangeProvider: handleChangeAIProvider,
    onChangeModel: (id: string) => setAiModelId(id),
    onChangeApiKey: (key: string) => setAiSessionKey(key),
    onToggleExperimental: (enabled: boolean) => {
      setAllowExperimentalBrowserDirect(enabled);
      if (!enabled) setAiSessionKey('');
    },
    onTestConnection: handleTestAIConnection,
    onSendMessage: handleSendAIMessage,
  };

  return (
    <AppShell
      currentScreen={currentScreen}
      onNavigate={navigate}
      user={user}
      theme={theme}
      onChangeTheme={(next) => {
        setTheme(next);
        showToast(`Theme set to ${next}`);
      }}
      onResetDemo={handleResetDemo}
      toastMessage={toastMessage}
    >
      {currentScreen === 'onboarding' && (
        <OnboardingScreen
          user={user}
          onSaveProfile={handleSaveProfile}
          onSkipToFeed={() => navigate('feed')}
        />
      )}

      {currentScreen === 'feed' && (
        <HomeFeedScreen
          projects={projects}
          user={user}
          onOpenProject={handleOpenProject}
          onPublishForProject={handlePublishForProject}
          onEditInterests={() => navigate('onboarding')}
          onToggleEndorse={handleToggleEndorse}
          onToggleBookmark={handleToggleBookmark}
          onToggleFollow={handleToggleFollow}
        />
      )}

      {currentScreen === 'publish' && (
        <PublishUpdateScreen
          projects={projects}
          user={user}
          preselectedProjectId={publishPreselectId}
          onPublish={handlePublish}
          onCancel={() => navigate('feed')}
        />
      )}

      {currentScreen === 'project' && activeProject && (
        <ProjectProgressScreen
          projects={projects}
          activeProject={activeProject}
          focusMilestoneId={focusMilestoneId}
          onClearFocusMilestone={() => setFocusMilestoneId(null)}
          onSelectProject={(id) => {
            setFocusMilestoneId(null);
            setActiveProjectId(id);
          }}
          onBackToFeed={() => navigate('feed')}
          onPublishForProject={(id) => handlePublishForProject(id)}
          onToggleFollow={handleToggleFollow}
          onToggleBookmark={handleToggleBookmark}
          onToggleEndorse={handleToggleEndorse}
          onAddComment={handleAddComment}
          onAddReply={handleAddReply}
          onToggleHelpfulComment={handleToggleHelpfulComment}
          onSetFeedbackStatus={handleSetFeedbackStatus}
        />
      )}

      {currentScreen === 'ai' && <AICompanionScreen {...aiWorkspaceProps} />}

      {currentScreen !== 'ai' && (
        <AICompanionDrawer
          {...aiWorkspaceProps}
          onOpenFullScreen={() => navigate('ai')}
        />
      )}
    </AppShell>
  );
}

export default App;
