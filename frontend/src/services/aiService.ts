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

  async sendRestaurantMessage(payload: AiChatRequest): Promise<AiChatResponse> {
    const { data } = await axiosInstance.post<AiChatResponse>('/api/ai/restaurant/chat', payload);
    return data;
  },

  async sendDeliveryMessage(payload: AiChatRequest): Promise<AiChatResponse> {
    const { data } = await axiosInstance.post<AiChatResponse>('/api/ai/delivery/chat', payload);
    return data;
  },
};
