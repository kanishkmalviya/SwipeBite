import type { AiChatRequest, AiChatResponse } from '../types/ai.types';
import { axiosInstance } from './api/axiosInstance';

export const aiService = {
  async sendCustomerMessage(payload: AiChatRequest): Promise<AiChatResponse> {
    const { data } = await axiosInstance.post<AiChatResponse>('/api/ai/chat', payload);
    return data;
  },

  async sendAdminMessage(payload: AiChatRequest): Promise<AiChatResponse> {
    const { data } = await axiosInstance.post<AiChatResponse>('/api/ai/admin/chat', payload);
    return data;
  },
};
