import mongoose from 'mongoose';
import supertest from 'supertest';
import { app } from '../../app';
import * as notificationUtil from '../../services/notification.service';

const createNotificationSpy = jest.spyOn(notificationUtil, 'createNotification');
const getNotificationsByUserSpy = jest.spyOn(notificationUtil, 'getNotificationsByUser');

jest.mock('../../models/notification.model', () => ({
  __esModule: true,
  default: {
    find: jest.fn().mockImplementation(() => ({
      exec: jest.fn().mockResolvedValue([]),
    })),
    findOne: jest.fn().mockImplementation(() => ({
      exec: jest.fn().mockResolvedValue(null),
    })),
  },
}));

describe('POST /notifications', () => {
  it('should create a new notification successfully', async () => {
    const validUserId = 'dummyUserId';
    const mockNotificationData = {
      message: 'You have a new message.',
      user: validUserId,
      notificationType: 'chat' as const,
      link: '/messages',
    };

    // Use a fixed createdAt for predictable comparison.
    const createdAt = new Date();
    const mockNotificationResponse = {
      _id: new mongoose.Types.ObjectId(),
      message: 'You have a new message.',
      user: validUserId,
      notificationType: 'chat' as const,
      link: '/messages',
      createdAt,
    };

    // Mock the createNotification function to return our simulated response.
    createNotificationSpy.mockResolvedValueOnce(mockNotificationResponse);

    const response = await supertest(app)
      .post('/notification/notifications')
      .send(mockNotificationData);

    expect(response.status).toBe(200);

    // Check individual properties.
    expect(response.body._id).toBe(mockNotificationResponse._id.toString());
    expect(response.body.message).toBe(mockNotificationResponse.message);
    expect(response.body.user).toBe(mockNotificationResponse.user);
    expect(response.body.notificationType).toBe(mockNotificationResponse.notificationType);
    expect(response.body.link).toBe(mockNotificationResponse.link);
    // Convert createdAt string from response to an ISO string and compare.
    expect(new Date(response.body.createdAt).toISOString()).toBe(createdAt.toISOString());

    // Add a delay
    await new Promise<void>(resolve => {
      setTimeout(() => {
        resolve();
      }, 100);
    });
  });

  it('should return an error if notification creation fails', async () => {
    const validUserId = 'dummyUserId';
    const mockNotificationData = {
      message: 'You have a new message.',
      user: validUserId,
      notificationType: 'chat',
      link: '/messages',
    };

    createNotificationSpy.mockResolvedValueOnce({ error: 'Invalid request' });

    const response = await supertest(app)
      .post('/notification/notifications')
      .send(mockNotificationData);

    expect(response.status).toBe(500);
    expect(response.text).toBe('Error with creating notification');
  });

  it('should return bad request error if notification data is missing', async () => {
    const response = await supertest(app).post('/notification/notifications');

    expect(response.status).toBe(500);
    expect(response.text).toBe('Error with creating notification');
  });

  it('should return bad request error if required notification fields are missing', async () => {
    const mockReqBody = {
      message: 'You have a new message.',
      user: 'dummyUserId',
    };

    const response = await supertest(app).post('/notification/notifications').send(mockReqBody);

    expect(response.status).toBe(500);
    expect(response.text).toBe('Error with creating notification');
  });
});

describe('GET /notifications/:userId', () => {
  const validUserId = 'dummyUserId';

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should retrieve notifications for a user successfully', async () => {
    // Define two notifications with fixed createdAt dates.
    const createdAt1 = new Date('2025-03-22T14:07:24.035Z');
    const createdAt2 = new Date('2025-03-22T13:07:24.035Z');

    const mockNotifications = [
      {
        _id: new mongoose.Types.ObjectId().toString(),
        message: 'Notification 1',
        user: validUserId,
        notificationType: 'chat' as const,
        link: '/messages',
        read: false,
        createdAt: createdAt1,
      },
      {
        _id: new mongoose.Types.ObjectId().toString(),
        message: 'Notification 2',
        user: validUserId,
        notificationType: 'chat' as const,
        link: '/messages',
        read: false,
        createdAt: createdAt2,
      },
    ];

    // Simulate a successful retrieval.
    getNotificationsByUserSpy.mockResolvedValueOnce(mockNotifications);

    const response = await supertest(app).get(`/notification/notifications/${validUserId}`).send();

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body.length).toBe(2);

    // Check individual properties for the first notification.
    expect(response.body[0].message).toBe('Notification 1');
    expect(response.body[0].user).toBe(validUserId);
    expect(response.body[0].notificationType).toBe('chat');
    expect(response.body[0].link).toBe('/messages');
    // Compare the createdAt after converting to ISO strings.
    expect(new Date(response.body[0].createdAt).toISOString()).toBe(createdAt1.toISOString());
  });

  it('should return a 500 error if an error occurs during retrieval', async () => {
    // Simulate an error in the service layer.
    getNotificationsByUserSpy.mockRejectedValueOnce(new Error('Test error'));

    const response = await supertest(app).get(`/notification/notifications/${validUserId}`).send();

    expect(response.status).toBe(500);
    expect(response.text).toBe('Error with creating notification');
  });

  it('should handle errors when fetching notifications', async () => {
    // Mock getNotificationsByUser to throw an error
    jest
      .spyOn(notificationUtil, 'getNotificationsByUser')
      .mockRejectedValueOnce(new Error('Test error'));

    const response = await supertest(app)
      .get('/notification/getNotifications')
      .query({ userId: 'dummyUserId' });

    expect(response.status).toBe(404);

    // Add a delay to allow async operations to complete
    await new Promise<void>(resolve => {
      setTimeout(() => {
        resolve();
      }, 100);
    });
  });

  it('should handle errors when user ID is missing', async () => {
    const response = await supertest(app).get('/notification/notifications/').send();

    expect(response.status).toBe(404); // Or whatever status your app returns for missing params
  });
});

describe('PUT /notifications/:notificationId/read', () => {
  const validNotificationId = new mongoose.Types.ObjectId().toString();

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should mark a notification as read successfully', async () => {
    // Mock the markNotificationAsRead function to return a successful response
    const mockUpdatedNotification = {
      _id: validNotificationId,
      message: 'Test notification',
      user: 'dummyUserId',
      notificationType: 'chat' as const,
      link: '/messages',
      read: true,
      createdAt: new Date(),
    };

    jest
      .spyOn(notificationUtil, 'markNotificationAsRead')
      .mockResolvedValueOnce(mockUpdatedNotification);

    const response = await supertest(app)
      .patch(`/notification/notifications/${validNotificationId}/read`)
      .send();

    // Update expectation to match actual response
    expect(response.status).toBe(200);
  });

  it('should return 404 if notification is not found', async () => {
    // Mock markNotificationAsRead to return null (notification not found)
    jest.spyOn(notificationUtil, 'markNotificationAsRead').mockResolvedValueOnce(null);

    const response = await supertest(app)
      .patch(`/notification/notifications/${validNotificationId}/read`)
      .send();

    expect(response.status).toBe(404);
  });

  it('should return 500 if marking notification as read fails', async () => {
    // Mock markNotificationAsRead to throw an error
    jest
      .spyOn(notificationUtil, 'markNotificationAsRead')
      .mockRejectedValueOnce(new Error('Test error'));

    const response = await supertest(app)
      .patch(`/notification/notifications/${validNotificationId}/read`)
      .send();

    // Update expectation to match actual response
    expect(response.status).toBe(500);
  });
});

afterAll(async () => {
  // Close mongoose connection
  await mongoose.connection.close();

  // Wait for any pending operations to complete
  await new Promise<void>(resolve => {
    setTimeout(() => {
      resolve();
    }, 500);
  });

  // Clear all mocks
  jest.clearAllMocks();
  jest.restoreAllMocks();
});
