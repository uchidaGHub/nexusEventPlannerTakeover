import mongoose from 'mongoose';
import EventModel from '../../models/event.model';
import {
  saveEvent,
  updateEvent,
  getEventById,
  addUserToRSVPList,
  removeUserFromRSVPList,
  getEvents,
  getEventsByUser,
  addFeedback,
  cancelEvent,
} from '../../services/event.service';
import { Event, DatabaseEvent, EventUpdate, EventFeedback } from '../../types/types';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const mockingoose = require('mockingoose');

describe('Event model', () => {
  beforeEach(() => {
    mockingoose.resetAll();
  });

  const mockEvent: Event = {
    title: 'event1',
    description: 'event for testing',
    location: 'Boston, MA',
    hostUser: 'user1',
    eventStartDate: new Date('2025-05-01T00:00:00Z'),
    eventEndDate: new Date('2025-05-01T12:00:00Z'),
    capacity: 30,
    hostedDate: new Date('2025-03-15T12:00:00Z'),
    community: 'communityId',
    category: 'Technology',
    listKeywords: [],
    listRSVPUsers: ['user1'],
    visibility: 'public',
    feedbacks: [],
    canceled: false,
  };

  const mockEventReturn: DatabaseEvent = {
    _id: new mongoose.Types.ObjectId(),
    title: 'event1',
    description: 'event for testing',
    location: 'Boston, MA',
    hostUser: 'user1',
    eventStartDate: new Date('2025-05-01T00:00:00Z'),
    eventEndDate: new Date('2025-05-01T12:00:00Z'),
    capacity: 30,
    hostedDate: new Date('2025-03-15T12:00:00Z'),
    community: 'communityId',
    category: 'Technology',
    listKeywords: [],
    listRSVPUsers: ['user1'],
    visibility: 'public',
    feedbacks: [],
    canceled: false,
  };

  describe('saveEvent', () => {
    beforeEach(() => {
      mockingoose.resetAll();
    });

    it('should return the saved event', async () => {
      mockingoose(EventModel).toReturn(mockEventReturn, 'create');

      const result = (await saveEvent(mockEvent)) as DatabaseEvent;

      expect(result._id).toBeDefined();
      expect(result.title).toEqual(mockEvent.title);
      expect(result.description).toEqual(mockEvent.description);
      expect(result.location).toEqual(mockEvent.location);
      expect(result.hostUser).toEqual(mockEvent.hostUser);
      expect(result.eventStartDate).toEqual(mockEvent.eventStartDate);
      expect(result.eventEndDate).toEqual(mockEvent.eventEndDate);
      expect(result.capacity).toEqual(mockEvent.capacity);
      expect(result.hostedDate).toEqual(mockEvent.hostedDate);
      expect(result.community).toEqual(mockEvent.community);
      expect(result.category).toEqual(mockEvent.category);
      expect(result.listKeywords).toEqual(mockEvent.listKeywords);
      expect(result.listRSVPUsers).toEqual(mockEvent.listRSVPUsers);
      expect(result.visibility).toEqual(mockEvent.visibility);
      expect(result.feedbacks).toEqual(mockEvent.feedbacks);
    });

    it('should throw an error if error when saving to database', async () => {
      jest
        .spyOn(EventModel, 'create')
        .mockRejectedValueOnce(() => new Error('Error saving document'));

      const saveError = await saveEvent(mockEvent);

      expect('error' in saveError).toBe(true);
    });
  });

  describe('updateEvent', () => {
    beforeEach(() => {
      mockingoose.resetAll();
    });

    const eventId = mockEventReturn._id;

    const eventUpdate: EventUpdate = {
      title: 'event1(UPDATED)',
      description: 'newDescription',
      location: 'Providence, RI',
      eventStartDate: new Date('2025-07-01T00:00:00Z'),
      eventEndDate: new Date('2025-07-01T12:00:00Z'),
      capacity: 20,
      category: 'Technology',
      listKeywords: ['k1', 'k2', 'k3'],
      visibility: 'protected',
    };

    const updatedEvent: DatabaseEvent = {
      ...mockEventReturn,
      title: 'event1(UPDATED)',
      description: 'newDescription',
      location: 'Providence, RI',
      eventStartDate: new Date('2025-07-01T00:00:00Z'),
      eventEndDate: new Date('2025-07-01T12:00:00Z'),
      capacity: 20,
      category: 'Technology',
      listKeywords: ['k1', 'k2', 'k3'],
      visibility: 'protected',
    };

    it('should return the updated event when updated successfully', async () => {
      mockingoose(EventModel).toReturn(updatedEvent, 'findOneAndUpdate');

      const result = (await updateEvent(eventId.toString(), eventUpdate)) as DatabaseEvent;

      expect(result._id).toEqual(eventId);
      expect(result.title).toEqual(eventUpdate.title);
      expect(result.description).toEqual(eventUpdate.description);
      expect(result.location).toEqual(eventUpdate.location);
      expect(result.hostUser).toEqual(mockEvent.hostUser);
      expect(result.eventStartDate).toEqual(eventUpdate.eventStartDate);
      expect(result.eventEndDate).toEqual(eventUpdate.eventEndDate);
      expect(result.capacity).toEqual(eventUpdate.capacity);
      expect(result.hostedDate).toEqual(mockEvent.hostedDate);
      expect(result.community).toEqual(mockEvent.community);
      expect(result.category).toEqual(eventUpdate.category);
      expect(result.listKeywords).toEqual(eventUpdate.listKeywords);
      expect(result.listRSVPUsers).toEqual(mockEvent.listRSVPUsers);
      expect(result.visibility).toEqual(eventUpdate.visibility);
      expect(result.feedbacks).toEqual(mockEvent.feedbacks);
    });

    it('should throw an error if the event is not found', async () => {
      mockingoose(EventModel).toReturn(null, 'findOneAndUpdate');

      const result = await updateEvent(eventId.toString(), eventUpdate);

      expect('error' in result).toBe(true);
    });
  });

  describe('getEventById', () => {
    beforeEach(() => {
      mockingoose.resetAll();
    });

    it('should retrieve a event by ID', async () => {
      mockingoose(EventModel).toReturn(mockEventReturn, 'findOne');
      const result = await getEventById(mockEventReturn._id.toString());

      if ('error' in result) {
        throw new Error('Expected an event, got an error');
      }

      expect(result._id).toEqual(mockEventReturn._id);
    });

    it('should return error if the chat is not found', async () => {
      mockingoose(EventModel).toReturn(null, 'findOne');

      const result = await getEventById(mockEventReturn._id.toString());

      expect('error' in result).toBe(true);
    });
  });

  describe('addUserToRSVPList', () => {
    beforeEach(() => {
      mockingoose.resetAll();
    });

    const mockUpdatedEvent = {
      ...mockEventReturn,
      listRSVPUsers: ['user1', 'user2'],
    };

    it('should retrieve a event with new user added to RSVP list', async () => {
      mockingoose(EventModel).toReturn(mockEventReturn, 'findOne');
      mockingoose(EventModel).toReturn(mockUpdatedEvent, 'findOneAndUpdate');
      const result = await addUserToRSVPList(mockEventReturn._id.toString(), 'user2');

      if ('error' in result) {
        throw new Error('Expected an event, got an error');
      }

      expect(result._id).toEqual(mockEventReturn._id);
      expect(result.listRSVPUsers).toEqual(['user1', 'user2']);
    });

    it('should return error if event is not found', async () => {
      mockingoose(EventModel).toReturn(null, 'findOne');
      mockingoose(EventModel).toReturn(mockUpdatedEvent, 'findOneAndUpdate');
      const result = await addUserToRSVPList(mockEventReturn._id.toString(), 'user2');

      expect(result).toEqual({ error: 'Error adding user: Error: Event not found' });
    });

    it('should return error if attempted to add user already in the list', async () => {
      mockingoose(EventModel).toReturn(mockEventReturn, 'findOne');
      mockingoose(EventModel).toReturn(mockUpdatedEvent, 'findOneAndUpdate');
      const result = await addUserToRSVPList(mockEventReturn._id.toString(), 'user1');

      expect(result).toEqual({ error: 'Error adding user: Error: User already in RSVP list' });
    });

    it("should return error if adding user will cause RSVP list to be more than event's capacity", async () => {
      const mockEventMaxCapacity = {
        ...mockEventReturn,
        capacity: 5,
        listRSVPUsers: ['user1', 'a', 'b', 'c', 'd'],
      };

      const mockEventOneMoreSpot = {
        ...mockEventReturn,
        capacity: 5,
        listRSVPUsers: ['user1', 'a', 'b', 'c'],
      };

      mockingoose(EventModel).toReturn(mockEventMaxCapacity, 'findOne');
      mockingoose(EventModel).toReturn(mockUpdatedEvent, 'findOneAndUpdate');
      const result1 = await addUserToRSVPList(mockEventReturn._id.toString(), 'user2');

      mockingoose(EventModel).toReturn(mockEventOneMoreSpot, 'findOne');
      mockingoose(EventModel).toReturn(mockUpdatedEvent, 'findOneAndUpdate');
      const result2 = await addUserToRSVPList(mockEventReturn._id.toString(), 'user2');

      expect(result1).toEqual({
        error: 'Error adding user: Error: RSVP list will exceed capacity',
      });
      expect(result2).not.toContain('error');
    });

    it('should return error if update failed', async () => {
      mockingoose(EventModel).toReturn(mockEventReturn, 'findOne');
      mockingoose(EventModel).toReturn(null, 'findOneAndUpdate');
      const result = await addUserToRSVPList(mockEventReturn._id.toString(), 'user2');

      expect(result).toEqual({ error: 'Error adding user: Error: Update failed' });
    });
  });

  describe('removeUserFromRSVPList', () => {
    beforeEach(() => {
      mockingoose.resetAll();
    });

    const mockEventTwoUsers = {
      ...mockEventReturn,
      listRSVPUsers: ['user1', 'user2'],
    };

    it('should retrieve a event with new user added to RSVP list', async () => {
      mockingoose(EventModel).toReturn(mockEventTwoUsers, 'findOne');
      mockingoose(EventModel).toReturn(mockEventReturn, 'findOneAndUpdate');
      const result = await removeUserFromRSVPList(mockEventTwoUsers.toString(), 'user2');

      if ('error' in result) {
        throw new Error('Expected an event, got an error');
      }

      expect(result._id).toEqual(mockEventTwoUsers._id);
      expect(result.listRSVPUsers).toEqual(['user1']);
    });

    it('should return error if event is not found', async () => {
      mockingoose(EventModel).toReturn(null, 'findOne');
      mockingoose(EventModel).toReturn(mockEventReturn, 'findOneAndUpdate');
      const result = await removeUserFromRSVPList(mockEventTwoUsers.toString(), 'user2');

      expect(result).toEqual({ error: 'Error deleting from RSVP list: Error: Event not found' });
    });

    it('should return error if attempted to remove host user', async () => {
      mockingoose(EventModel).toReturn(mockEventTwoUsers, 'findOne');
      mockingoose(EventModel).toReturn(mockEventReturn, 'findOneAndUpdate');
      const result = await removeUserFromRSVPList(
        mockEventTwoUsers.toString(),
        mockEventTwoUsers.hostUser,
      );

      expect(result).toEqual({
        error: 'Error deleting from RSVP list: Error: Cannot remove the user same as host user',
      });
    });

    it('should return error if deleting user does not exist in the list', async () => {
      mockingoose(EventModel).toReturn(mockEventTwoUsers, 'findOne');
      mockingoose(EventModel).toReturn(mockEventReturn, 'findOneAndUpdate');
      const result = await removeUserFromRSVPList(mockEventTwoUsers.toString(), 'user3');

      expect(result).toEqual({
        error: 'Error deleting from RSVP list: Error: Given user not in listRSVP list',
      });
    });

    it('should return error if update failed', async () => {
      mockingoose(EventModel).toReturn(mockEventTwoUsers, 'findOne');
      mockingoose(EventModel).toReturn(null, 'findOneAndUpdate');
      const result = await removeUserFromRSVPList(mockEventTwoUsers.toString(), 'user2');

      expect(result).toEqual({ error: 'Error deleting from RSVP list: Error: Update failed' });
    });
  });

  const eventId1 = new mongoose.Types.ObjectId();
  const eventId2 = new mongoose.Types.ObjectId();
  const eventId3 = new mongoose.Types.ObjectId();
  const eventId4 = new mongoose.Types.ObjectId();

  const event1: DatabaseEvent = {
    ...mockEventReturn,
    _id: eventId1,
    eventStartDate: new Date('2010-05-01T00:00:00Z'),
    eventEndDate: new Date('2010-05-02T00:00:00Z'),
  };

  const event2: DatabaseEvent = {
    ...mockEventReturn,
    _id: eventId2,
    community: 'communityId2',
    eventStartDate: new Date('2030-05-01T00:00:00Z'),
    eventEndDate: new Date('2030-05-02T00:00:00Z'),
  };

  const event3: DatabaseEvent = {
    ...mockEventReturn,
    _id: eventId3,
    eventStartDate: new Date('2030-02-01T00:00:00Z'),
    eventEndDate: new Date('2030-02-02T00:00:00Z'),
  };

  const event4: DatabaseEvent = {
    ...mockEventReturn,
    _id: eventId4,
    eventStartDate: new Date('2027-02-01T00:00:00Z'),
    eventEndDate: new Date('2027-02-02T00:00:00Z'),
    canceled: true,
  };

  describe('getEvents', () => {
    beforeEach(() => {
      mockingoose.resetAll();
    });

    it('should retrieve list of all non-cancelled events that starts after current date, sorted from earliest start date', async () => {
      mockingoose(EventModel).toReturn([event1, event2, event3, event4], 'find');

      const result = await getEvents();

      expect(result).toHaveLength(2);
      expect(result).toEqual([event3, event2]);
    });

    it('should retrieve list of all events with the communityId, if provided', async () => {
      mockingoose(EventModel).toReturn([event1, event2, event3], 'find');

      const result1 = await getEvents('communityId2');
      const result2 = await getEvents('communityId');
      const result3 = await getEvents('communityId256');

      expect(result1).toHaveLength(1);
      expect(result1).toEqual([event2]);
      expect(result2).toHaveLength(1);
      expect(result2).toEqual([event3]);
      expect(result3).toHaveLength(0);
      expect(result3).toEqual([]);
    });

    it('should return an empty array if error occured in the find', async () => {
      mockingoose(EventModel).toReturn(null, 'find');

      const result = await getEvents();

      expect(result).toEqual([]);
    });
  });

  describe('getEventsByUser', () => {
    it('should retrieve list of all events that contains user of given username in their RSVP list; include completed/canceled events given true', async () => {
      mockingoose(EventModel).toReturn([event1, event2, event3, event4], 'find');

      const result = await getEventsByUser('user1', true);

      expect(result).toHaveLength(4);
      expect(result).toEqual([event1, event4, event3, event2]);
    });

    it('should retrieve list of all events that contains user of given username in their RSVP list; do not include completed/cenceled events given false', async () => {
      mockingoose(EventModel).toReturn([event1, event2, event3, event4], 'find');

      const result = await getEventsByUser('user1', false);

      expect(result).toHaveLength(2);
      expect(result).toEqual([event3, event2]);
    });

    it('should return an empty array if error occured in the find', async () => {
      mockingoose(EventModel).toReturn(null, 'find');

      const result1 = await getEventsByUser('user1', true);
      const result2 = await getEventsByUser('user1', false);

      expect(result1).toEqual([]);
      expect(result2).toEqual([]);
    });
  });

  describe('addFeedback', () => {
    beforeEach(() => {
      mockingoose.resetAll();
    });

    const eventId = mockEventReturn._id;

    const feedback: EventFeedback = {
      username: 'user2',
      rating: 4,
      comment: 'this event was good',
    };

    const updatedEvent: DatabaseEvent = {
      ...mockEventReturn,
      feedbacks: [feedback],
    };

    it('should return new event object with new feedback in its feedbacks list, when feedback is added', async () => {
      mockingoose(EventModel).toReturn(mockEventReturn, 'findOne');
      mockingoose(EventModel).toReturn(updatedEvent, 'findOneAndUpdate');

      const result = await addFeedback(eventId.toString(), feedback);

      if ('error' in result) {
        throw Error('addFeedback should return without an error');
      }

      expect(result._id).toEqual(eventId);
      expect(result.feedbacks.length).toEqual(1);
      expect(result.feedbacks[0].username).toEqual(feedback.username);
      expect(result.feedbacks[0].rating).toEqual(feedback.rating);
      expect(result.feedbacks[0].comment).toEqual(feedback.comment);
    });

    it('should return error if event of given ID is not found', async () => {
      mockingoose(EventModel).toReturn(null, 'findOne');
      mockingoose(EventModel).toReturn(updatedEvent, 'findOneAndUpdate');

      const result = await addFeedback(eventId.toString(), feedback);

      expect(result).toEqual({ error: 'Error adding feedback: Error: Event not found' });
    });

    it('should return error if adding feedback failed', async () => {
      mockingoose(EventModel).toReturn(mockEventReturn, 'findOne');
      mockingoose(EventModel).toReturn(null, 'findOneAndUpdate');

      const result = await addFeedback(eventId.toString(), feedback);

      expect(result).toEqual({ error: 'Error adding feedback: Error: Add feedback failed' });
    });
  });

  describe('cancelEvent', () => {
    beforeEach(() => {
      mockingoose.resetAll();
    });

    const eventId = mockEventReturn._id;

    const updatedEvent: DatabaseEvent = {
      ...mockEventReturn,
      canceled: true,
    };

    it('should cancel the event with given ID', async () => {
      mockingoose(EventModel).toReturn(updatedEvent, 'findOneAndUpdate');

      const result = await cancelEvent(eventId.toString());

      if ('error' in result) {
        throw Error('addFeedback should return without an error');
      }

      expect(result._id).toEqual(eventId);
      expect(result.canceled).toBe(true);
    });

    it('should return error if event of given ID is not found', async () => {
      mockingoose(EventModel).toReturn(null, 'findOneAndUpdate');

      const result = await cancelEvent(eventId.toString());

      expect('error' in result).toBe(true);
    });
  });
});
