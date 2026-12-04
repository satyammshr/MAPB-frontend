export interface ConversationDto {
  id: number;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface MessageDto {
  id: number;
  conversationId: number;
  role: 'user' | 'assistant' | 'system';
  content: string;
  providerName?: string;
  modelId?: string;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  createdAt: string;
}

export interface ConversationDetailDto {
  conversation: ConversationDto;
  messages: MessageDto[];
}

export interface ProviderCapabilities {
  streaming: boolean;
  chat: boolean;
  vision: boolean;
  functionCalling: boolean;
  jsonMode: boolean;
}

export interface ProviderModel {
  modelId: string;
  displayName: string;
  contextWindow?: number;
  enabled: boolean;
}

export interface ProviderHealthInfo {
  healthy: boolean;
  latencyMs: number;
  status: string;
  details?: string;
}

export interface ProviderDto {
  providerName: string;
  displayName: string;
  enabled: boolean;
  hasApiKey: boolean;
  maskedApiKey?: string;
  baseUrl?: string;
  priority: number;
  healthStatus?: string;
  lastHealthCheckAt?: string;
  lastError?: string;
  capabilities: ProviderCapabilities;
  models: ProviderModel[];
  totalTokens: number;
  requestCount: number;
}

export interface ProviderSaveRequest {
  providerName: string;
  apiKey?: string;
  baseUrl?: string;
  enabled?: boolean;
  priority?: number;
}

export interface ChatRequest {
  conversationId?: number | null;
  message: string;
  provider?: string;
  model?: string;
  autoRoute?: boolean;
  temperature?: number;
  maxTokens?: number;
}

export interface ChatEvent {
  type: 'message_start' | 'content' | 'provider_switch' | 'message_complete' | 'error' | string;
  conversationId?: number;
  messageId?: number;
  providerName?: string;
  modelId?: string;
  content?: string;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  error?: string;
}

export interface SettingsDto {
  theme: string;
  autoRoute: boolean;
  defaultProvider?: string;
  defaultModel?: string;
}

export interface RoutingHistoryDto {
  id: number;
  conversationId?: number;
  providerName: string;
  modelId: string;
  status: string;
  reason?: string;
  latencyMs?: number;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  createdAt: string;
}

export interface DashboardDto {
  providers: ProviderDto[];
  routingHistory: RoutingHistoryDto[];
  totalTokens: number;
}
