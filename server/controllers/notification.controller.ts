import express, { Request, Response, Router } from 'express';
import { NotificationData } from '@fake-stack-overflow/shared/types/notification';
import { FakeSOSocket } from '../types/types';
import {
  createNotification,
  getNotificationsByUser,
  markNotificationAsRead,
} from '../services/notification.service';

const notificationController = (socket: FakeSOSocket): Router => {
  const router = express.Router();

  /**
   * Creates a new notification and saves it to the database.
   * If there is an error, the appropriate HTTP response status and message are returned.
   *
   * @param req The HTTP request object containing notification data in the body.
   * @param res The HTTP response object used to send back the created notification or an error message.
   *
   * @returns A Promise that resolves to void.
   */
  const createNotificationHandler = async (req: Request, res: Response): Promise<void> => {
    try {
      const notificationData: NotificationData = req.body;
      const notification = await createNotification(notificationData);

      if (!notification || 'error' in notification) {
        throw new Error('Error while creating notification');
      }

      socket.emit('notificationUpdate', notification);
      res.status(200).json(notification);
    } catch (err) {
      res.status(500).send('Error with creating notification');
    }
  };

  /**
   * Retrieves all notifications for a specific user, sorted by creation time (newest first).
   * If there is an error, the appropriate HTTP response status and message are returned.
   *
   * @param req The HTTP request object containing the user ID in the URL parameters.
   * @param res The HTTP response object used to send back the notifications or an error message.
   *
   * @returns A Promise that resolves to void.
   */
  const getNotificationsByUserHandler = async (req: Request, res: Response): Promise<void> => {
    try {
      const { userId } = req.params;
      const notifications = await getNotificationsByUser(userId);
      if (!notifications || (Array.isArray(notifications) && notifications.length === 0)) {
        res.status(404).send(`No notifications found for user with ID "${userId}"`);
        return;
      }

      res.json(notifications);
    } catch (err) {
      res.status(500).send('Error with creating notification');
    }
  };

  const markNotificationAsReadHandler = async (req: Request, res: Response): Promise<void> => {
    try {
      const { notificationId } = req.params;
      const notification = await markNotificationAsRead(notificationId);
      if (!notification || 'error' in notification) {
        res.status(404).send(`Notification not found with ID "${notificationId}"`);
        return;
      }
      res.json(notification);
    } catch (err) {
      res.status(500).send('Error marking notification as read');
    }
  };

  // Define routes for notifications.
  router.post('/notifications', createNotificationHandler);
  router.get('/notifications/:userId', getNotificationsByUserHandler);
  router.patch('/notifications/:notificationId/read', markNotificationAsReadHandler);

  return router;
};

export default notificationController;
