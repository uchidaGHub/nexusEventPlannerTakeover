import mongoose from 'mongoose';
import { NotificationData } from '@fake-stack-overflow/shared/types/notification';
import NotificationModel from '../../models/notification.model';
import { createNotification, getNotificationsByUser } from '../../services/notification.service';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const mockingoose = require('mockingoose');

describe('Notification model', () => {
  beforeEach(() => {
    mockingoose.resetAll();
  });

  describe('createNotification', () => {
    beforeEach(() => {
      mockingoose.resetAll();
    });

    const notificationData: NotificationData = {
      message: 'New message received',
      user: 'user123',
      notificationType: 'chat',
      link: '/messages',
      read: false,
      createdAt: new Date('2025-03-10T00:00:00.000Z'),
    };

    it('should create a notification successfully', async () => {
      const mockCreatedNotification = {
        _id: new mongoose.Types.ObjectId(),
        ...notificationData,
      };

      mockingoose(NotificationModel).toReturn(mockCreatedNotification, 'create');

      const result = await createNotification(notificationData);

      if ('error' in result) {
        throw new Error('Error creating notification');
      }

      expect(result.message).toBe('New message received');
      expect(result.user).toBe('user123');
      expect(result.notificationType).toBe('chat');
      expect(result.link).toBe('/messages');
      expect(result.read).toBe(false);
      expect(result.createdAt).toEqual(new Date('2025-03-10T00:00:00.000Z'));
    });

    it('should return an error if error when saving notification to database', async () => {
      // Mock an error when saving the notification
      jest
        .spyOn(NotificationModel, 'create')
        .mockRejectedValueOnce(new Error('Error saving notification'));

      // Call the createNotification function
      const saveError = await createNotification(notificationData);
      // Ensure that the response contains an 'error' property
      expect('error' in saveError).toBe(true);
    });
  });
});

describe('getNotificationsByUser', () => {
  const userId = 'user123';

  const notification1: NotificationData = {
    message: 'Notification 1',
    user: userId,
    notificationType: 'chat',
    link: '/chat/1',
    read: false,
    createdAt: new Date('2025-03-10T00:00:00.000Z'),
  };

  const notification2: NotificationData = {
    message: 'Notification 2',
    user: userId,
    notificationType: 'chat',
    link: '/chat/2',
    read: false,
    createdAt: new Date('2025-03-09T00:00:00.000Z'),
  };

  it('should return notifications for a user sorted by newest first', async () => {
    // Create mock notifications with generated _id fields.
    const notifications = [
      { _id: new mongoose.Types.ObjectId(), ...notification1 },
      { _id: new mongoose.Types.ObjectId(), ...notification2 },
    ];

    // Mock the find method to return our notifications array.
    // Assuming the query sorts notifications by createdAt descending, so notification1 should be first.
    mockingoose(NotificationModel).toReturn(notifications, 'find');

    const result = await getNotificationsByUser(userId);

    // Narrow the type before comparing (if result contains error, the test should fail)
    if ('error' in result[0]) {
      throw new Error(`Expected valid notifications, but got error: ${result[0].error}`);
    }

    if ('error' in result[1]) {
      throw new Error('Error creating notification');
    }

    // Verify the notifications are returned as an array and sorted as expected.
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBe(2);

    // Compare individual properties while ignoring _id
    expect(result[0].message).toBe('Notification 1');
    expect(result[0].user).toBe(userId);
    expect(result[0].notificationType).toBe('chat');
    expect(result[0].link).toBe('/chat/1');
    expect(result[0].read).toBe(false);
    expect(result[0].createdAt).toEqual(new Date('2025-03-10T00:00:00.000Z'));

    expect(result[1].message).toBe('Notification 2');
    expect(result[1].user).toBe(userId);
    expect(result[1].notificationType).toBe('chat');
    expect(result[1].link).toBe('/chat/2');
    expect(result[1].read).toBe(false);
    expect(result[1].createdAt).toEqual(new Date('2025-03-09T00:00:00.000Z'));
  });

  it('should return an error if there is an error fetching notifications', async () => {
    // Simulate an error when querying the database.
    mockingoose(NotificationModel).toReturn(new Error('Test error'), 'find');
    const result = await getNotificationsByUser(userId);
    expect(result).toEqual([{ error: 'Error with fetching notifications' }]);
  });
});
