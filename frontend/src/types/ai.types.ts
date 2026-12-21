export interface AiChatMessage {
  role: 'user' | 'assistant';
  content: string;
  toolsUsed?: string[];
  data?: unknown;
}

export interface AiChatRequest {
  message: string;
  history: Array<{ role: string; content: string }>;
}

export interface AiChatResponse {
  reply: string;
  toolsUsed: string[];
  data: unknown;
  llmConfigured: boolean;
}
