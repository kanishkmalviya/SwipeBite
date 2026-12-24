export interface AiChatMessage {
  role: 'user' | 'assistant';
  content: string;
  toolsUsed?: string[];
  data?: unknown;
}

export interface AiLocationPayload {
  latitude: number;
  longitude: number;
  accuracy: number;
  trackingEnabled: boolean;
}

export interface AiChatRequest {
  message: string;
  history: Array<{ role: string; content: string }>;
  location?: AiLocationPayload;
}

export interface AiChatResponse {
  reply: string;
  toolsUsed: string[];
  data: unknown;
  llmConfigured: boolean;
}
