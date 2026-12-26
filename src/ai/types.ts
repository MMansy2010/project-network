export type AIProviderId = 'demo' | 'gemini' | 'openai' | 'anthropic';

export type AIChatMode = 'general' | 'project';

export type AIConnectionStatus =
  | 'idle'
  | 'testing'
  | 'connected'
  | 'backend-required'
  | 'error';

export interface AIModelOption {
  id: string;
  label: string;
  note: string;
}

export interface AIProviderSpec {
  id: AIProviderId;
  name: string;
  description: string;
  requiresKey: boolean;
  browserDirectSupported: 'simulated' | 'experimental-opt-in' | 'backend-only';
  securityNotice: string;
  models: AIModelOption[];
}

export interface AIContextCategories {
  description: boolean;
  milestones: boolean;
  feedback: boolean;
  revisions: boolean;
}

export interface AIProjectPermission {
  projectId: string;
  granted: boolean;
  categories: AIContextCategories;
}

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant' | 'system-notice';
  content: string;
  timestamp: string;
  providerId: AIProviderId;
  modelId: string;
  isSimulated: boolean;
  mode: AIChatMode;
  projectId?: string;
  sharedCategories?: (keyof AIContextCategories)[];
}

export interface AIConversation {
  id: string;
  title: string;
  mode: AIChatMode;
  projectId?: string;
  updatedAt: string;
  messages: AIMessage[];
}

export interface AITransportRequest {
  providerId: AIProviderId;
  modelId: string;
  mode: AIChatMode;
  userPrompt: string;
  history: Pick<AIMessage, 'role' | 'content'>[];
  systemInstruction: string;
  projectContextText: string | null;
  /** In-memory session key only; never persisted or logged. */
  apiKey?: string;
  /** Must be explicitly opted in by user for experimental browser-direct calls. */
  allowExperimentalBrowserDirect?: boolean;
}

export interface AITransportResponse {
  content: string;
  isSimulated: boolean;
}

export interface AITestConnectionResult {
  ok: boolean;
  status: AIConnectionStatus;
  message: string;
}

export interface AITransport {
  testConnection: (params: {
    providerId: AIProviderId;
    modelId: string;
    apiKey?: string;
    allowExperimentalBrowserDirect?: boolean;
  }) => Promise<AITestConnectionResult>;
  sendMessage: (request: AITransportRequest) => Promise<AITransportResponse>;
}
