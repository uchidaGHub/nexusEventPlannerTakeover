import { NotificationResponse } from '@fake-stack-overflow/shared/types/notification';
import api from './config';

const NOTIFICATION_API_URL = `${process.env.REACT_APP_SERVER_URL}/notification`;

/**
 * Interface for the request body when creating a new notification.
 * Contains:
 * - user: The user ID who will receive the notification.
 * - message: The notification message.
 * - notificationType: The type of notification (e.g., 'chat', 'question', etc.).
 * - link: (Optional) A link to navigate when the notification is clicked.
 */
interface CreateNotificationRequestBody {
  user: string;
  message: string;
  notificationType: string;
  link?: string;
}

/**
 * Creates a new notification for a user.
 *
 * @param user - The user ID who will receive the notification.
 * @param message - The notification message.
 * @param notificationType - The type of notification.
 * @param link - An optional link to navigate to.
 * @throws Error Throws an error if the request fails or the response status is not 200.
 */
const createNotification = async (
  user: string,
  message: string,
  notificationType: string,
  link?: string,
): Promise<NotificationResponse> => {
  const reqBody: CreateNotificationRequestBody = {
    user,
    message,
    notificationType,
    link,
  };

  const res = await api.post(`${NOTIFICATION_API_URL}/notifications`, reqBody);

  if (res.status !== 200) {
    throw new Error('Error while creating a new notification');
  }
  return res.data;
};

/**
 * Retrieves notifications for a specific user.
 *
 * @param username - The username of the user to fetch notifications for.
 * @throws Error Throws an error if the request fails or the response status is not 200.
 */
const getNotifications = async (userId: string): Promise<NotificationResponse[]> => {
  const res = await api.get(`${NOTIFICATION_API_URL}/notifications/${userId}`);
  if (res.status !== 200) {
    throw new Error('Error while fetching notifications');
  }
  return res.data;
};

/**
 * Marks a notification as read.
 *
 * @param notificationId - The ID of the notification to mark as read.
 * @throws Error Throws an error if the request fails or the response status is not 200.
 */
const markNotificationAsRead = async (notificationId: string): Promise<NotificationResponse> => {
  const res = await api.patch(`${NOTIFICATION_API_URL}/notifications/${notificationId}/read`);

  if (res.status !== 200) {
    throw new Error('Error while marking notification as read');
  }
  return res.data;
};

export { createNotification, getNotifications, markNotificationAsRead };
