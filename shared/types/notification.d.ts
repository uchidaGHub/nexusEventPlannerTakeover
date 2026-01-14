// import mongoose from 'mongoose';

/**
 * Represents the data required to create a new notification.
 * - 'message': The notification message.
 * - 'user': The ID (string) of the user receiving the notification.
 * - 'notificationType': The type of notification (e.g., 'chat', 'question', 'game', 'tag').
 * - 'link': (Optional) A link that directs the user to the page when the notification is pointing to.
 * - 'read': (Optional) A boolean indicating if the notification has been read. Defaults to false.
 * - 'createdAt': (Optional) The date and time when the notification was created. Defaults to the current date.
 */

export interface NotificationData {
  message: string;
  user: string;
  notificationType: 'chat' | 'question' | 'game' | 'tag' | 'event';
  link?: string;
  read?: boolean;
  createdAt?: Date;
}

/**
 * Represents a notification stored in the database.
 * - Extends NotificationData with an additional '_id' field.
 */
export interface DatabaseNotification extends NotificationData {
  _id?: mongoose.Types.ObjectId;
}

/**
 * Type representing possible responses for a Notification-related operation.
 * - Either a 'DatabaseNotification' object (with optional _id) or an error message.
 */
export type NotificationResponse =
  | (DatabaseNotification & { _id: mongoose.Types.ObjectId })
  | { error: string };
