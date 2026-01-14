import supertest from 'supertest';
import mongoose from 'mongoose';
import { app } from '../../app';
import * as eventService from '../../services/event.service';
import { DatabaseEvent } from '../../types/types';

const saveEventSpy = jest.spyOn(eventService, 'saveEvent');
const updateEventSpy = jest.spyOn(eventService, 'updateEvent');
const getEventSpy = jest.spyOn(eventService, 'getEventById');
const addUserToRSVPSpy = jest.spyOn(eventService, 'addUserToRSVPList');
const removeUserFromRSVPSpy = jest.spyOn(eventService, 'removeUserFromRSVPList');
const getEventsSpy = jest.spyOn(eventService, 'getEvents');
const getEventsByUserSpy = jest.spyOn(eventService, 'getEventsByUser');
const addFeedbackSpy = jest.spyOn(eventService, 'addFeedback');
const cancelEventSpy = jest.spyOn(eventService, 'cancelEvent');

describe('Event controller', () => {
  const communityId = new mongoose.Types.ObjectId();
  const eventId = new mongoose.Types.ObjectId();

  const mockEvent: DatabaseEvent = {
    _id: eventId,
    title: 'event1',
    description: 'event for testing',
    location: 'Boston, MA',
    hostUser: 'user1',
    eventStartDate: new Date('2025-05-01T00:00:00Z'),
    eventEndDate: new Date('2025-05-01T12:00:00Z'),
    capacity: 30,
    hostedDate: new Date('2025-03-01T00:00:00Z'),
    community: communityId.toString(),
    category: 'Technology',
    listKeywords: [],
    listRSVPUsers: ['user1'],
    visibility: 'public',
    feedbacks: [],
    canceled: false,
  };

  const mockReqBody = {
    title: mockEvent.title,
    description: mockEvent.description,
    location: mockEvent.location,
    hostUser: mockEvent.hostUser,
    eventStartDate: '2025-05-01T00:00:00Z',
    eventEndDate: '2025-05-01T12:00:00Z',
    capacity: mockEvent.capacity,
    community: communityId,
    category: mockEvent.category,
    listKeywords: mockEvent.listKeywords,
    visibility: mockEvent.visibility,
  };

  describe('POST /event/createEvent', () => {
    it('should create a new event given correct arguments', async () => {
      saveEventSpy.mockResolvedValueOnce(mockEvent);

      const response = await supertest(app).post('/event/createEvent').send(mockReqBody);

      expect(response.status).toBe(200);
      expect(saveEventSpy).toHaveBeenCalled();

      await new Promise<void>(resolve => {
        setTimeout(() => {
          resolve();
        }, 100);
      });
    });

    it('should return 400 for request missing body', async () => {
      const response = await supertest(app).post('/event/createEvent');

      expect(response.status).toBe(400);
      expect(response.text).toBe('Invalid event body');
    });

    it('should return 400 for request missing title', async () => {
      const badReqBody = {
        description: mockEvent.description,
        location: mockEvent.location,
        hostUser: mockEvent.hostUser,
        eventStartDate: mockReqBody.eventStartDate,
        eventEndDate: mockReqBody.eventEndDate,
        capacity: mockEvent.capacity,
        community: {
          _id: communityId,
        },
        category: mockEvent.category,
        listKeywords: mockEvent.listKeywords,
        visibility: mockEvent.visibility,
      };

      const response = await supertest(app).post('/event/createEvent').send(badReqBody);

      expect(response.status).toBe(400);
      expect(response.text).toBe('Invalid event body');
    });

    it('should return 400 for request with empty title', async () => {
      const badReqBody1 = {
        ...mockReqBody,
        title: '',
      };

      const badReqBody2 = {
        ...mockReqBody,
        title: '     ',
      };

      const response1 = await supertest(app).post('/event/createEvent').send(badReqBody1);
      const response2 = await supertest(app).post('/event/createEvent').send(badReqBody2);

      expect(response1.status).toBe(400);
      expect(response1.text).toBe('Invalid event body');
      expect(response2.status).toBe(400);
      expect(response2.text).toBe('Invalid event body');
    });

    it('should return 400 for request missing description', async () => {
      const badReqBody = {
        title: mockEvent.title,
        location: mockEvent.location,
        hostUser: mockEvent.hostUser,
        eventStartDate: mockReqBody.eventStartDate,
        eventEndDate: mockReqBody.eventEndDate,
        capacity: mockEvent.capacity,
        community: {
          _id: communityId,
        },
        category: mockEvent.category,
        listKeywords: mockEvent.listKeywords,
        visibility: mockEvent.visibility,
      };

      const response = await supertest(app).post('/event/createEvent').send(badReqBody);

      expect(response.status).toBe(400);
      expect(response.text).toBe('Invalid event body');
    });

    it('should return 400 for request with empty description', async () => {
      const badReqBody1 = {
        ...mockReqBody,
        description: '',
      };

      const badReqBody2 = {
        ...mockReqBody,
        description: '     ',
      };

      const response1 = await supertest(app).post('/event/createEvent').send(badReqBody1);
      const response2 = await supertest(app).post('/event/createEvent').send(badReqBody2);

      expect(response1.status).toBe(400);
      expect(response1.text).toBe('Invalid event body');
      expect(response2.status).toBe(400);
      expect(response2.text).toBe('Invalid event body');
    });

    it('should return 400 for request missing capacity', async () => {
      const badReqBody = {
        title: mockEvent.title,
        description: mockEvent.description,
        location: mockEvent.location,
        hostUser: mockEvent.hostUser,
        eventStartDate: mockReqBody.eventStartDate,
        eventEndDate: mockReqBody.eventEndDate,
        community: {
          _id: communityId,
        },
        category: mockEvent.category,
        listKeywords: mockEvent.listKeywords,
        visibility: mockEvent.visibility,
      };

      const response = await supertest(app).post('/event/createEvent').send(badReqBody);

      expect(response.status).toBe(400);
      expect(response.text).toBe('Invalid event body');
    });

    it('should return 400 for request with capacity less than 5', async () => {
      const badReqBody1 = {
        ...mockReqBody,
        capacity: 2,
      };

      const badReqBody2 = {
        ...mockReqBody,
        capacity: 4,
      };

      const goodReqBody = {
        ...mockReqBody,
        capacity: 5,
      };

      saveEventSpy.mockResolvedValueOnce(mockEvent);

      const response1 = await supertest(app).post('/event/createEvent').send(badReqBody1);
      const response2 = await supertest(app).post('/event/createEvent').send(badReqBody2);
      const response3 = await supertest(app).post('/event/createEvent').send(goodReqBody);

      expect(response1.status).toBe(400);
      expect(response1.text).toBe('Invalid event body');
      expect(response2.status).toBe(400);
      expect(response2.text).toBe('Invalid event body');
      expect(response3.status).toBe(200);
    });

    it('should return 400 for request missing event start date', async () => {
      const badReqBody = {
        title: mockEvent.title,
        description: mockEvent.description,
        location: mockEvent.location,
        eventEndDate: mockReqBody.eventEndDate,
        hostUser: mockEvent.hostUser,
        capacity: mockEvent.capacity,
        community: {
          _id: communityId,
        },
        category: mockEvent.category,
        listKeywords: mockEvent.listKeywords,
        visibility: mockEvent.visibility,
      };

      const response = await supertest(app).post('/event/createEvent').send(badReqBody);

      expect(response.status).toBe(400);
      expect(response.text).toBe('Invalid event body');
    });

    it('should return 400 for request missing event end date', async () => {
      const badReqBody = {
        title: mockEvent.title,
        description: mockEvent.description,
        location: mockEvent.location,
        eventStartDate: mockReqBody.eventStartDate,
        hostUser: mockEvent.hostUser,
        capacity: mockEvent.capacity,
        community: {
          _id: communityId,
        },
        category: mockEvent.category,
        listKeywords: mockEvent.listKeywords,
        visibility: mockEvent.visibility,
      };

      const response = await supertest(app).post('/event/createEvent').send(badReqBody);

      expect(response.status).toBe(400);
      expect(response.text).toBe('Invalid event body');
    });

    it('should return 400 for request with end date before or at same time as start date', async () => {
      const badReqBody1 = {
        ...mockReqBody,
        eventStartDate: '2025-05-01T12:00:00Z',
        eventEndDate: '2025-05-01T00:00:00Z',
      };

      const badReqBody2 = {
        ...mockReqBody,
        eventStartDate: '2025-05-01T12:00:00Z',
        eventEndDate: '2025-05-01T12:00:00Z',
      };

      const response1 = await supertest(app).post('/event/createEvent').send(badReqBody1);
      const response2 = await supertest(app).post('/event/createEvent').send(badReqBody2);

      expect(response1.status).toBe(400);
      expect(response1.text).toBe('Invalid event body');
      expect(response2.status).toBe(400);
      expect(response2.text).toBe('Invalid event body');
    });

    it('should return 400 for request missing host user', async () => {
      const badReqBody = {
        title: mockEvent.title,
        description: mockEvent.description,
        location: mockEvent.location,
        eventStartDate: mockReqBody.eventStartDate,
        eventEndDate: mockReqBody.eventEndDate,
        capacity: mockEvent.capacity,
        community: {
          _id: communityId,
        },
        category: mockEvent.category,
        listKeywords: mockEvent.listKeywords,
        visibility: mockEvent.visibility,
      };

      const response = await supertest(app).post('/event/createEvent').send(badReqBody);

      expect(response.status).toBe(400);
      expect(response.text).toBe('Invalid event body');
    });

    it('should return 400 for request missing location', async () => {
      const badReqBody = {
        title: mockEvent.title,
        description: mockEvent.description,
        hostUser: mockEvent.hostUser,
        eventStartDate: mockReqBody.eventStartDate,
        eventEndDate: mockReqBody.eventEndDate,
        capacity: mockEvent.capacity,
        community: {
          _id: communityId,
        },
        category: mockEvent.category,
        listKeywords: mockEvent.listKeywords,
        visibility: mockEvent.visibility,
      };

      const response = await supertest(app).post('/event/createEvent').send(badReqBody);

      expect(response.status).toBe(400);
      expect(response.text).toBe('Invalid event body');
    });

    it('should return 400 for request missing community', async () => {
      const badReqBody = {
        title: mockEvent.title,
        description: mockEvent.description,
        location: mockEvent.location,
        hostUser: mockEvent.hostUser,
        eventStartDate: mockReqBody.eventStartDate,
        eventEndDate: mockReqBody.eventEndDate,
        capacity: mockEvent.capacity,
        category: mockEvent.category,
        listKeywords: mockEvent.listKeywords,
        visibility: mockEvent.visibility,
      };

      const response = await supertest(app).post('/event/createEvent').send(badReqBody);

      expect(response.status).toBe(400);
      expect(response.text).toBe('Invalid event body');
    });

    it('should return 400 for request missing listCategories', async () => {
      const badReqBody = {
        title: mockEvent.title,
        description: mockEvent.description,
        location: mockEvent.location,
        hostUser: mockEvent.hostUser,
        eventStartDate: mockReqBody.eventStartDate,
        eventEndDate: mockReqBody.eventEndDate,
        capacity: mockEvent.capacity,
        community: {
          _id: communityId,
        },
        listKeywords: mockEvent.listKeywords,
        visibility: mockEvent.visibility,
      };

      const response = await supertest(app).post('/event/createEvent').send(badReqBody);

      expect(response.status).toBe(400);
      expect(response.text).toBe('Invalid event body');
    });

    it('should return 400 for request missing listKeywords', async () => {
      const badReqBody = {
        title: mockEvent.title,
        description: mockEvent.description,
        location: mockEvent.location,
        hostUser: mockEvent.hostUser,
        eventStartDate: mockReqBody.eventStartDate,
        eventEndDate: mockReqBody.eventEndDate,
        capacity: mockEvent.capacity,
        community: {
          _id: communityId,
        },
        category: mockEvent.category,
        visibility: mockEvent.visibility,
      };

      const response = await supertest(app).post('/event/createEvent').send(badReqBody);

      expect(response.status).toBe(400);
      expect(response.text).toBe('Invalid event body');
    });

    it('should return 400 for request missing visibility', async () => {
      const badReqBody = {
        title: mockEvent.title,
        description: mockEvent.description,
        location: mockEvent.location,
        hostUser: mockEvent.hostUser,
        eventStartDate: mockReqBody.eventStartDate,
        eventEndDate: mockReqBody.eventEndDate,
        capacity: mockEvent.capacity,
        community: {
          _id: communityId,
        },
        category: mockEvent.category,
        listKeywords: mockEvent.listKeywords,
      };

      const response = await supertest(app).post('/event/createEvent').send(badReqBody);

      expect(response.status).toBe(400);
      expect(response.text).toBe('Invalid event body');
    });

    it('should return 400 for request with invalid word in visibility', async () => {
      const badReqBody = {
        ...mockReqBody,
        visibility: 'YAJU&U',
      };

      const goodReqBody1 = {
        ...mockReqBody,
        visibility: 'public',
      };

      const goodReqBody2 = {
        ...mockReqBody,
        visibility: 'protected',
      };

      const goodReqBody3 = {
        ...mockReqBody,
        visibility: 'private',
      };

      saveEventSpy.mockResolvedValue(mockEvent);

      const response1 = await supertest(app).post('/event/createEvent').send(badReqBody);
      const response2 = await supertest(app).post('/event/createEvent').send(goodReqBody1);
      const response3 = await supertest(app).post('/event/createEvent').send(goodReqBody2);
      const response4 = await supertest(app).post('/event/createEvent').send(goodReqBody3);

      expect(response1.status).toBe(400);
      expect(response1.text).toBe('Invalid event body');
      expect(response2.status).toBe(200);
      expect(response3.status).toBe(200);
      expect(response4.status).toBe(200);
    });

    it('should return 500 for a database error while saving', async () => {
      saveEventSpy.mockResolvedValueOnce({ error: 'Error saving event' });

      const response = await supertest(app).post('/event/createEvent').send(mockReqBody);

      expect(response.status).toBe(500);
    });
  });

  describe('PATCH /updateEvent', () => {
    const updateReqBody = {
      ...mockReqBody,
      title: 'newEvent1',
      location: 'Providence, RI',
    };

    it('should successfully return updated event object given correct arguments', async () => {
      updateEventSpy.mockResolvedValueOnce({
        ...mockEvent,
        title: updateReqBody.title,
        location: updateReqBody.location,
      });

      const response = await supertest(app)
        .patch(`/event/${eventId.toString()}/updateEvent`)
        .send(updateReqBody);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        ...mockEvent,
        _id: eventId.toString(),
        title: updateReqBody.title,
        location: updateReqBody.location,
        community: communityId.toString(),
        eventStartDate: mockEvent.eventStartDate.toISOString(),
        eventEndDate: mockEvent.eventEndDate.toISOString(),
        hostedDate: mockEvent.hostedDate.toISOString(),
      });
      expect(updateEventSpy).toHaveBeenCalledWith(eventId.toString(), {
        ...updateReqBody,
        eventStartDate: mockEvent.eventStartDate,
        eventEndDate: mockEvent.eventEndDate,
        community: mockEvent.community,
      });
    });

    it('should return 404 for request missing params', async () => {
      const response = await supertest(app).patch('/event/updateEvent').send(updateReqBody);

      expect(response.status).toBe(404);
    });

    it('should return 400 for request missing body', async () => {
      const response = await supertest(app).patch(`/event/${eventId}/updateEvent`);

      expect(response.status).toBe(400);
      expect(response.text).toBe('Invalid event update request');
    });

    it('should return 400 for request missing or invalid any fields', async () => {
      const badReqBody = {
        title: '      ',
        location: mockEvent.location,
        hostUser: mockEvent.hostUser,
        eventStartDate: '2025-05-01T12:00:00Z',
        eventEndDate: '2025-05-01T00:00:00Z',
        capacity: mockEvent.capacity,
        category: mockEvent.category,
        visibility: 'YAJU&U',
      };

      const response = await supertest(app).patch(`/event/${eventId}/updateEvent`).send(badReqBody);

      expect(response.status).toBe(400);
      expect(response.text).toBe('Invalid event update request');
    });

    it('should return 500 for a database error while updating', async () => {
      updateEventSpy.mockResolvedValueOnce({ error: 'Error updating event' });

      const response = await supertest(app)
        .patch(`/event/${eventId}/updateEvent`)
        .send(mockReqBody);

      expect(response.status).toBe(500);
    });
  });

  describe('GET /event/:eventId', () => {
    it('should retrieve an event by ID', async () => {
      getEventSpy.mockResolvedValueOnce(mockEvent);

      const response = await supertest(app).get(`/event/getEvent/${eventId}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        ...mockEvent,
        _id: eventId.toString(),
        community: communityId.toString(),
        eventStartDate: mockEvent.eventStartDate.toISOString(),
        eventEndDate: mockEvent.eventEndDate.toISOString(),
        hostedDate: mockEvent.hostedDate.toISOString(),
      });
      expect(getEventSpy).toHaveBeenCalledWith(eventId.toString());
    });

    it('should return 404 for request missing eventId', async () => {
      const response = await supertest(app).get('/event/getEvent');

      expect(response.status).toBe(404);
    });

    it('should return 500 if getEventById fails', async () => {
      getEventSpy.mockResolvedValueOnce({ error: 'Service error' });

      const response = await supertest(app).get(`/event/getEvent/${eventId}`);

      expect(response.status).toBe(500);
    });
  });

  describe('POST /event/:eventId/rsvpUser', () => {
    const mockEventAddedUser = {
      ...mockEvent,
      listRSVPUsers: ['user1', 'user2'],
    };

    const rsvpReqBody = {
      userId: 'user2',
    };

    it('should correctly return an event with new user added to its RSVP list', async () => {
      addUserToRSVPSpy.mockResolvedValueOnce(mockEventAddedUser);

      const response = await supertest(app).post(`/event/${eventId}/rsvpUser`).send(rsvpReqBody);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        ...mockEvent,
        _id: eventId.toString(),
        community: communityId.toString(),
        eventStartDate: mockEvent.eventStartDate.toISOString(),
        eventEndDate: mockEvent.eventEndDate.toISOString(),
        hostedDate: mockEvent.hostedDate.toISOString(),
        listRSVPUsers: ['user1', 'user2'],
      });
      expect(addUserToRSVPSpy).toHaveBeenCalledWith(eventId.toString(), 'user2');
    });

    it('should return 404 for request without an eventId', async () => {
      const response = await supertest(app).post(`/event/rsvpUser`).send(rsvpReqBody);

      expect(response.status).toBe(404);
    });

    it('should return 400 for request missing a body', async () => {
      const response = await supertest(app).post(`/event/${eventId}/rsvpUser`);

      expect(response.status).toBe(400);
    });

    it('should return 400 for request missing userId in its body', async () => {
      const badReqBody = {};

      const response = await supertest(app).post(`/event/${eventId}/rsvpUser`).send(badReqBody);

      expect(response.status).toBe(400);
    });

    it('should return 400 for request with an empty userId', async () => {
      const badReqBody = {
        userId: '       ',
      };

      const response = await supertest(app).post(`/event/${eventId}/rsvpUser`).send(badReqBody);

      expect(response.status).toBe(400);
    });

    it('should return 500 if addUserToRSVPList fails', async () => {
      addUserToRSVPSpy.mockResolvedValueOnce({ error: 'Service Error' });

      const response = await supertest(app).post(`/event/${eventId}/rsvpUser`).send(rsvpReqBody);

      expect(response.status).toBe(500);
    });
  });

  describe('POST /event/:eventId/cancelRSVP', () => {
    const rsvpReqBody = {
      userId: 'user2',
    };

    it('should correctly return an event with given user deleted from its RSVP list', async () => {
      removeUserFromRSVPSpy.mockResolvedValueOnce(mockEvent);

      const response = await supertest(app).post(`/event/${eventId}/cancelRSVP`).send(rsvpReqBody);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        ...mockEvent,
        _id: eventId.toString(),
        community: communityId.toString(),
        eventStartDate: mockEvent.eventStartDate.toISOString(),
        eventEndDate: mockEvent.eventEndDate.toISOString(),
        hostedDate: mockEvent.hostedDate.toISOString(),
        listRSVPUsers: ['user1'],
      });
      expect(removeUserFromRSVPSpy).toHaveBeenCalledWith(eventId.toString(), 'user2');
    });

    it('should return 404 for request without an eventId', async () => {
      const response = await supertest(app).post(`/event/cancelRSVP`).send(rsvpReqBody);

      expect(response.status).toBe(404);
    });

    it('should return 400 for request missing a body', async () => {
      const response = await supertest(app).post(`/event/${eventId}/cancelRSVP`);

      expect(response.status).toBe(400);
    });

    it('should return 400 for request missing userId in its body', async () => {
      const badReqBody = {};
      const response = await supertest(app).post(`/event/${eventId}/cancelRSVP`).send(badReqBody);

      expect(response.status).toBe(400);
    });

    it('should return 400 for request with an empty userId', async () => {
      const badReqBody = {
        userId: '       ',
      };
      const response = await supertest(app).post(`/event/${eventId}/cancelRSVP`).send(badReqBody);

      expect(response.status).toBe(400);
    });

    it('should return 500 if removeUserFromRSVPList fails', async () => {
      removeUserFromRSVPSpy.mockResolvedValueOnce({ error: 'Service Error' });

      const response = await supertest(app).post(`/event/${eventId}/cancelRSVP`).send(rsvpReqBody);

      expect(response.status).toBe(500);
    });
  });

  describe('GET /event/getEvents', () => {
    it('should correctly return a list of upcoming events that exists in the database', async () => {
      getEventsSpy.mockResolvedValueOnce([mockEvent]);

      const response = await supertest(app).get('/event/getUpcomingEvents');

      expect(response.status).toBe(200);
      expect(response.body).toEqual([
        {
          ...mockEvent,
          _id: eventId.toString(),
          community: communityId.toString(),
          eventStartDate: mockEvent.eventStartDate.toISOString(),
          eventEndDate: mockEvent.eventEndDate.toISOString(),
          hostedDate: mockEvent.hostedDate.toISOString(),
        },
      ]);
      expect(getEventsSpy).toHaveBeenCalled();
    });
  });

  describe('GET /event/getEventsByUser', () => {
    it('should correctly return a list of events with given user exists in their RSVP list; service method should be called with true', async () => {
      getEventsByUserSpy.mockResolvedValueOnce([mockEvent]);

      const response = await supertest(app).get(
        '/event/getEventsByUser/user=user1&includeCompleted=true',
      );

      expect(response.status).toBe(200);
      expect(response.body).toEqual([
        {
          ...mockEvent,
          _id: eventId.toString(),
          community: communityId.toString(),
          eventStartDate: mockEvent.eventStartDate.toISOString(),
          eventEndDate: mockEvent.eventEndDate.toISOString(),
          hostedDate: mockEvent.hostedDate.toISOString(),
        },
      ]);
      expect(getEventsByUserSpy).toHaveBeenCalledWith('user1', true);
    });

    it('should correctly return a list of events with given user exists in their RSVP list; service method should be called with false', async () => {
      getEventsByUserSpy.mockResolvedValueOnce([mockEvent]);

      const response = await supertest(app).get(
        '/event/getEventsByUser/user=user2&includeCompleted=false',
      );

      expect(response.status).toBe(200);
      expect(response.body).toEqual([
        {
          ...mockEvent,
          _id: eventId.toString(),
          community: communityId.toString(),
          eventStartDate: mockEvent.eventStartDate.toISOString(),
          eventEndDate: mockEvent.eventEndDate.toISOString(),
          hostedDate: mockEvent.hostedDate.toISOString(),
        },
      ]);
      expect(getEventsByUserSpy).toHaveBeenCalledWith('user2', false);
    });

    it('should return 404 for request missing userId', async () => {
      const response = await supertest(app).get('/event/getEventsByUser/includeCompleted=true');

      expect(response.status).toBe(404);
    });

    it('should return 404 for request missing includeCompletedEvents', async () => {
      const response = await supertest(app).get('/event/getEventsByUser/user=user1');

      expect(response.status).toBe(404);
    });

    it('should return 400 for request with invalid includeCompleted value', async () => {
      const response = await supertest(app).get(
        '/event/getEventsByUser/user=user1&includeCompleted=hannyaaaa',
      );

      expect(response.status).toBe(400);
    });
  });

  describe('POST event/:eventId/addFeedback', () => {
    const feedback = {
      username: 'user2',
      rating: 4,
      comment: 'comment for event',
    };

    const feedbackId = new mongoose.Types.ObjectId();

    const feedbackReturn = {
      ...feedback,
      _id: feedbackId.toString(),
    };

    it('should successfully return updated event object with added feedback when given correct arguments', async () => {
      addFeedbackSpy.mockResolvedValueOnce({
        ...mockEvent,
        feedbacks: [feedbackReturn],
      });

      const response = await supertest(app).post(`/event/${eventId}/addFeedback/`).send(feedback);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        ...mockEvent,
        _id: eventId.toString(),
        community: communityId.toString(),
        eventStartDate: mockEvent.eventStartDate.toISOString(),
        eventEndDate: mockEvent.eventEndDate.toISOString(),
        hostedDate: mockEvent.hostedDate.toISOString(),
        feedbacks: [feedbackReturn],
      });
      expect(addFeedbackSpy).toHaveBeenCalledWith(eventId.toString(), feedback);
    });

    it('should return 404 for request missing eventId', async () => {
      const response = await supertest(app).post(`/event/addFeedback/`).send(feedback);

      expect(response.status).toBe(404);
    });

    it('should return 400 for request missing body', async () => {
      const response = await supertest(app).post(`/event/${eventId}/addFeedback/`);

      expect(response.status).toBe(400);
    });

    it('should return 400 for request missing username', async () => {
      const badReqBody = {
        rating: 4,
        comment: 'comment',
      };

      const response = await supertest(app).post(`/event/${eventId}/addFeedback/`).send(badReqBody);

      expect(response.status).toBe(400);
    });

    it('should return 400 for request with empty username', async () => {
      const badReqBody = {
        username: '   ',
        rating: 4,
        comment: 'comment',
      };

      const response = await supertest(app).post(`/event/${eventId}/addFeedback/`).send(badReqBody);

      expect(response.status).toBe(400);
    });

    it('should return 400 for request missing rating', async () => {
      const badReqBody = {
        username: 'user2',
        comment: 'comment',
      };

      const response = await supertest(app).post(`/event/${eventId}/addFeedback/`).send(badReqBody);

      expect(response.status).toBe(400);
    });

    it('should return 400 for request with invalid rating value', async () => {
      const badReqBody1 = {
        username: 'user2',
        rating: 0,
        comment: 'comment',
      };

      const goodReqBody1 = {
        ...badReqBody1,
        rating: 1,
      };

      const goodReqBody2 = {
        ...badReqBody1,
        rating: 5,
      };

      const badReqBody2 = {
        ...badReqBody1,
        rating: 6,
      };

      addFeedbackSpy.mockResolvedValue({
        ...mockEvent,
        feedbacks: [feedbackReturn],
      });

      const response1 = await supertest(app)
        .post(`/event/${eventId}/addFeedback/`)
        .send(badReqBody1);
      const response2 = await supertest(app)
        .post(`/event/${eventId}/addFeedback/`)
        .send(goodReqBody1);
      const response3 = await supertest(app)
        .post(`/event/${eventId}/addFeedback/`)
        .send(goodReqBody2);
      const response4 = await supertest(app)
        .post(`/event/${eventId}/addFeedback/`)
        .send(badReqBody2);

      expect(response1.status).toBe(400);
      expect(response2.status).toBe(200);
      expect(response3.status).toBe(200);
      expect(response4.status).toBe(400);
    });

    it('should return 400 for request missing comment, but empty comment should be allowed', async () => {
      const badReqBody = {
        username: 'user2',
        rating: 4,
      };

      const goodReqBody = {
        username: 'user2',
        rating: 4,
        comment: '',
      };

      addFeedbackSpy.mockResolvedValueOnce({
        ...mockEvent,
        feedbacks: [feedbackReturn],
      });

      const response1 = await supertest(app)
        .post(`/event/${eventId}/addFeedback/`)
        .send(badReqBody);
      const response2 = await supertest(app)
        .post(`/event/${eventId}/addFeedback/`)
        .send(goodReqBody);

      expect(response1.status).toBe(400);
      expect(response2.status).toBe(200);
    });

    it('should return 500 for failure in server side', async () => {
      addFeedbackSpy.mockResolvedValueOnce({ error: 'Error adding feedback' });

      const response = await supertest(app).post(`/event/${eventId}/addFeedback/`).send(feedback);

      expect(response.status).toBe(500);
    });
  });

  describe('post/:eventId/cancel', () => {
    const mockCanceledEvent = {
      ...mockEvent,
      canceled: true,
    };

    it('should cancel event of given ID in params', async () => {
      cancelEventSpy.mockResolvedValueOnce(mockCanceledEvent);

      const response = await supertest(app).post(`/event/${eventId}/cancel`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        ...mockEvent,
        _id: eventId.toString(),
        community: communityId.toString(),
        eventStartDate: mockEvent.eventStartDate.toISOString(),
        eventEndDate: mockEvent.eventEndDate.toISOString(),
        hostedDate: mockEvent.hostedDate.toISOString(),
        canceled: true,
      });
      expect(cancelEventSpy).toHaveBeenCalledWith(eventId.toString());
    });

    it('should respond 404 if eventId is not given', async () => {
      const response = await supertest(app).post(`/event/cancel`);

      expect(response.status).toBe(404);
    });

    it('should respond 500 if error on server side', async () => {
      cancelEventSpy.mockResolvedValueOnce({ error: 'Error cancelling event' });

      const response = await supertest(app).post(`/event/${eventId}/cancel`);

      expect(response.status).toBe(500);
    });
  });
});
