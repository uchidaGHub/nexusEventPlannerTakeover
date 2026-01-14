import { Schema } from 'mongoose';

/**
 * Mongoose schema for the Notification collection.
 *
 * This schema defines the structure for storing notifications in the database.
 * Each notification includes the following fields:
 * - 'message': The notification message.
 * - 'user': A reference to the User who is receiving the notification.
 * - 'notificationType': The type of notification (e.g., 'chat', 'question', 'game', 'tag').
 * - 'link': (Optional) A link that directs the user to the respective page when the notification is clicked.
 * - 'read': A boolean indicating if the notification has been read or not.
 * - 'createdAt': The date and time which the notification was created.
 */
const notificationSchema: Schema = new Schema(
  {
    message: {
      type: String,
      required: true,
    },
    user: {
      type: String,
      required: true,
    },
    notificationType: {
      type: String,
      enum: ['chat', 'question', 'game', 'tag', 'event'],
      required: true,
    },
    link: {
      type: String,
    },
    read: {
      type: Boolean,
      default: false,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { collection: 'Notification' },
);

export default notificationSchema;
