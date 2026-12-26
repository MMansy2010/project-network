export type Screen = 'onboarding' | 'feed' | 'publish' | 'project' | 'ai';

export type ThemePreference = 'light' | 'dark' | 'system';

export interface UserProfile {
  name: string;
  handle: string;
  instance: string;
  bio: string;
  interests: string[];
  skills: string[];
  goals: string[];
  onboarded: boolean;
}

export type AttachmentType = 'image' | 'code' | 'link' | 'sketch';

export interface Attachment {
  id: string;
  type: AttachmentType;
  title: string;
  subtitle?: string;
  codeSnippet?: string;
  language?: string;
  url?: string;
  visualVariant?: 'eink' | 'typeface' | 'architecture' | 'glaze' | 'ledger' | 'custom';
}

export interface FeedbackReply {
  id: string;
  authorName: string;
  authorHandle: string;
  timestamp: string;
  body: string;
}

export type FeedbackCategory = 'critique' | 'suggestion' | 'question' | 'encouragement';

export type FeedbackStatus = 'open' | 'addressed' | 'not-adopted';

export interface StructuredFeedbackBody {
  worksWell?: string;
  couldImprove?: string;
  nextStep?: string;
}

export interface FeedbackComment {
  id: string;
  authorName: string;
  authorHandle: string;
  authorRole: string;
  timestamp: string;
  body: string;
  structured?: StructuredFeedbackBody;
  category: FeedbackCategory;
  status: FeedbackStatus;
  statusNote?: string;
  helpfulCount: number;
  isHelpfulByMe?: boolean;
  incorporatedInVersion?: string;
  replies: FeedbackReply[];
}

export type MilestoneStage = 'exploration' | 'prototype' | 'feedback-requested' | 'revised';

export interface Milestone {
  id: string;
  projectId: string;
  version: string;
  title: string;
  summary: string;
  createdAt: string;
  stage: MilestoneStage;
  feedbackQuestion?: string;
  feedbackFocusTags?: string[];
  feedbackConstraints?: string;
  attachments: Attachment[];
  comments: FeedbackComment[];
  revisionOfVersion?: string;
  influencedByCommentIds?: string[];
  whatChanged?: string[];
  whatWasLearned?: string;
  endorsements: number;
  isEndorsedByMe?: boolean;
}

export type ProjectStatus = 'in-progress' | 'seeking-feedback' | 'revised' | 'paused';

export interface Project {
  id: string;
  title: string;
  tagline: string;
  description: string;
  authorName: string;
  authorHandle: string;
  authorInstance: string;
  authorRole: string;
  category: string;
  tags: string[];
  status: ProjectStatus;
  currentVersion: string;
  startedAt: string;
  updatedAt: string;
  followersCount: number;
  isFollowing?: boolean;
  isBookmarked?: boolean;
  milestones: Milestone[];
}
