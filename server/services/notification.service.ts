import {
  NotificationData,
  NotificationResponse,
} from '@fake-stack-overflow/shared/types/notification';
import NotificationModel from '../models/notification.model';

/**
 * Creates and saves a new notification to the database.
 * @param {NotificationData} data - The notification data to save.
 *   - message: The notification message.
 *   - user: The user ID as a string.
 *   - notificationType: The type of notification (e.g., 'chat', 'question', 'game', 'tag').
 *   - link: (Optional) A link to navigate when the notification is clicked.
 * @returns {Promise<NotificationResponse>} - The saved notification or an error object.
 */
export const createNotification = async (data: NotificationData): Promise<NotificationResponse> => {
  try {
    // Ensure user remains a string and is stored as a reference in the schema.
    const result = await NotificationModel.create({
      ...data,
      user: data.user,
    });
    return result;
  } catch (error) {
    return { error: 'Error with creating notification' };
  }
};

/**
 * Retrieves notifications for a specified user, sorted by creation time (newest first).
 * @param {string} userId - The ID of the user to fetch notifications for.
 * @param {boolean} unreadOnly - If true, only returns unread notifications.
 * @returns {Promise<NotificationResponse[]>} - An array of notifications or an error object.
 */
export const getNotificationsByUser = async (
  userId: string,
  unreadOnly = false,
): Promise<NotificationResponse[]> => {
  try {
    interface NotificationQuery {
      user: string;
      read?: boolean;
    }
    const query: NotificationQuery = { user: userId };
    if (unreadOnly) {
      query.read = false;
    }
    const result = await NotificationModel.find(query).sort({ createdAt: -1 });
    return result;
  } catch (error) {
    return [{ error: 'Error with fetching notifications' }];
  }
};

export const markNotificationAsRead = async (notificationId: string) => {
  try {
    const notification = await NotificationModel.findByIdAndUpdate(
      notificationId,
      { read: true },
      { new: true },
    );
    return notification;
  } catch (error) {
    return { error: 'Failed to mark notification as read' };
  }
};
