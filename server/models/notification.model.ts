import mongoose, { Model } from 'mongoose';
import { DatabaseNotification } from '@fake-stack-overflow/shared/types/notification';
import notificationSchema from './schema/notification.schema';
/**
 * Mongoose model for the `Notification` collection.
 *
 * This model is created using the `DatabaseNotification` interface and the `notificationSchema`,
 * representing the `Notification` collection in the MongoDB database, and provides an interface
 * for interacting with stored notifications.
 *
 * @type {Model<DatabaseNotification>}
 */
const NotificationModel: Model<DatabaseNotification> = mongoose.model<DatabaseNotification>(
  'Notification',
  notificationSchema,
);

export default NotificationModel;
