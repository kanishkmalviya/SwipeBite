import type { NotificationResponse } from '../types/delivery.types';
import { API_ENDPOINTS } from './api/apiEndpoints';
import { axiosInstance } from './api/axiosInstance';

export const notificationService = {
  async getUserNotifications(userId: number): Promise<NotificationResponse[]> {
    const { data } = await axiosInstance.get<NotificationResponse[]>(
      API_ENDPOINTS.NOTIFICATIONS.BY_USER(userId)
    );
    return data;
  },

  async getUnreadNotifications(userId: number): Promise<NotificationResponse[]> {
    const { data } = await axiosInstance.get<NotificationResponse[]>(
      API_ENDPOINTS.NOTIFICATIONS.UNREAD(userId)
    );
    return data;
  },

  async markAsRead(id: number): Promise<NotificationResponse> {
    const { data } = await axiosInstance.put<NotificationResponse>(
      API_ENDPOINTS.NOTIFICATIONS.MARK_READ(id)
    );
    return data;
  },

  async deleteNotification(id: number): Promise<void> {
    await axiosInstance.delete(API_ENDPOINTS.NOTIFICATIONS.BY_ID(id));
  },
};
