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

export interface AiCartItemPayload {
  foodId: number;
  foodName: string;
  price: number;
  quantity: number;
}

export interface AiCartPayload {
  restaurantId: number | null;
  itemCount: number;
  subtotal: number;
  items: AiCartItemPayload[];
}

export interface AiChatRequest {
  message: string;
  history: Array<{ role: string; content: string }>;
  location?: AiLocationPayload;
  cart?: AiCartPayload;
}

export interface AiCartAction {
  action: 'ADD_ITEM' | 'UPDATE_QUANTITY' | 'REMOVE_ITEM' | 'CLEAR_CART';
  foodId?: number;
  foodName?: string;
  quantity?: number;
}

export interface AiChatResponse {
  reply: string;
  toolsUsed: string[];
  data: unknown;
  llmConfigured: boolean;
  cartAction?: AiCartAction | null;
}
