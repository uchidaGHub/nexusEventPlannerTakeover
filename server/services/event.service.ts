import EventModel from '../models/event.model';
import { Event, DatabaseEvent, EventResponse, EventUpdate, EventFeedback } from '../types/types';

/**
 * Saves a new event to the database.
 *
 * @param {Event} event - The event object to be saved. Contains all basic informations of event.
 * @returns {Promise<EventResponse>} - Resolves with the saved event object, or error message.
 */
export const saveEvent = async (event: Event): Promise<EventResponse> => {
  try {
    const savedEvent: DatabaseEvent = await EventModel.create(event);
    if (!savedEvent) {
      throw Error('Failed to create event');
    }

    return savedEvent;
  } catch (error) {
    return { error: `Error occured when saving event: ${error} ` };
  }
};

/**
 * Updates event information in the database.
 *
 * @param {string} eventId - The Object ID of an event to update.
 * @param {Partial<Event>} updates - An object containing the fields to update and their new values.
 * @returns {Promise<EventResponse>} - Resolves with the updated event object, or an error message.
 */
export const updateEvent = async (
  eventId: string,
  updates: EventUpdate,
): Promise<EventResponse> => {
  try {
    const updatedEvent: DatabaseEvent | null = await EventModel.findByIdAndUpdate(
      eventId,
      { $set: updates },
      { new: true },
    );

    if (!updatedEvent) {
      throw Error('Error updating event');
    }

    return updatedEvent;
  } catch (error) {
    return { error: `Error occured when updating event: ${error}` };
  }
};

/**
 * Get event data of provided ID.
 *
 * @param {string} eventId - The ID of the event to get.
 * @returns {Promise<EventResponse>} - Resolves with the found event object or an error message.
 */
export const getEventById = async (eventId: string): Promise<EventResponse> => {
  try {
    const recievedEvent: DatabaseEvent | null = await EventModel.findById(eventId);

    if (!recievedEvent) {
      throw Error('Event not found');
    }

    return recievedEvent;
  } catch (error) {
    return { error: `Error occured when fincing event: ${error}` };
  }
};

/**
 * Add user to the event's list of participants, if not already in the list.
 * Throw error if given user is already in the list, or adding user will cause event's RSVP list to exceed its capacity.
 *
 * @param {string} eventId - The ID of the event to add participants to.
 * @param {string} userId - The username of the user to add as the event's participant.
 * @returns {Promise<EventResponse>} - Resolves with the found event object or an error message.
 */
export const addUserToRSVPList = async (
  eventId: string,
  userId: string,
): Promise<EventResponse> => {
  try {
    const eventFound = await EventModel.findById(eventId);

    if (!eventFound) {
      throw new Error('Event not found');
    }

    if (eventFound.listRSVPUsers.find(u => u === userId)) {
      throw new Error('User already in RSVP list');
    }

    if (eventFound.listRSVPUsers.length === eventFound.capacity) {
      throw new Error('RSVP list will exceed capacity');
    }

    const updatedEvent = await EventModel.findByIdAndUpdate(
      eventId,
      { $push: { listRSVPUsers: userId } },
      { new: true },
    );

    if (!updatedEvent) {
      throw new Error('Update failed');
    }

    return updatedEvent;
  } catch (error) {
    return { error: `Error adding user: ${error}` };
  }
};

/**
 * Delete user with given user ID from RSPV list of event of given ID.
 * If given an user ID that does not exists in the event's RSPV list, or that user ID is same as host user, throw error.
 * @param {string} eventId - ID of an event object to remove RSPV user from.
 * @param {string} userId - ID of an user to remove from RSPV list.
 * @return {Promise<EventResponse>} - Resolves with the found event object or an error message.
 */
export const removeUserFromRSVPList = async (
  eventId: string,
  userId: string,
): Promise<EventResponse> => {
  try {
    const eventFound = await EventModel.findById(eventId);

    if (!eventFound) {
      throw new Error('Event not found');
    }

    if (eventFound.hostUser === userId) {
      throw new Error('Cannot remove the user same as host user');
    }

    if (!eventFound.listRSVPUsers.find(u => u === userId)) {
      throw new Error('Given user not in listRSVP list');
    }

    const updatedEvent = await EventModel.findByIdAndUpdate(
      eventId,
      { $pull: { listRSVPUsers: userId } },
      { new: true },
    );

    if (!updatedEvent) {
      throw new Error('Update failed');
    }

    return updatedEvent;
  } catch (error) {
    return { error: `Error deleting from RSVP list: ${error}` };
  }
};

/**
 * Retrives all events object currently exists in the database, start time is after right now, and is not cencelled.
 * Must be sorted in order of starting time, earliest first. Does not show events that are 'private'.
 * @param communityId Optional community ID to filter events by
 * @return {Promise<EventResponse[]>} - Resolves with all events object in the database or an error message.
 */
export const getEvents = async (communityId?: string): Promise<EventResponse[]> => {
  try {
    const events = await EventModel.find().lean();
    const now = new Date();
    if (!events) {
      return [];
    }

    let upcomingEvents = events.filter(e => {
      const startDate = new Date(e.eventStartDate);
      return startDate > now && e.visibility !== 'private' && !e.canceled;
    });

    // Filter by community if communityId is provided
    if (communityId) {
      upcomingEvents = upcomingEvents.filter(e => e.community === communityId);
    }

    upcomingEvents.sort((e1, e2) => {
      const date1 = new Date(e1.eventStartDate);
      const date2 = new Date(e2.eventStartDate);
      return date1.getTime() - date2.getTime();
    });

    return upcomingEvents;
  } catch (error) {
    return [];
  }
};

/**
 * Retrieves all events object currently exists in the database, and have given username as their list of RSVP users.
 * Must be stored in order of starting time, earliest first.
 * @param userId - Username of an user to be contained in the returned events' RSVP list.
 * @param includeCompleted - True, if want to include completed/canceled events in the returned list. Flase, if not.
 * @return {Promise<EventResponse[]>} - Resolves with all events object in the database with given user in RSVP list, or an error message.
 */
export const getEventsByUser = async (
  userId: string,
  includeCompleted: boolean,
): Promise<EventResponse[]> => {
  try {
    const events = await EventModel.find({ listRSVPUsers: userId }).lean();
    events.sort((e1, e2) => e1.eventStartDate.getTime() - e2.eventStartDate.getTime());

    if (includeCompleted) {
      return events;
    }

    const upcomingEvents = events.filter(
      e => new Date(e.eventStartDate) > new Date() && !e.canceled,
    );

    return upcomingEvents;
  } catch (error) {
    return [];
  }
};

/**
 * Add given feedback object to the feedbacks array of the event object of given ID.
 * If the feedback of same username already exists in the feedbacks array, its rating
 * and comment will be overridden.
 * @param eventId - ID of an event object to add feedback to.
 * @param feedback - Feedback object to add to event's feedbacks array.
 * @return {Promise<EventResponse>} - Resolves with an updated event object, or an error.
 */
export const addFeedback = async (
  eventId: string,
  feedback: EventFeedback,
): Promise<EventResponse> => {
  try {
    const eventFound = await EventModel.findById(eventId);

    if (!eventFound) {
      throw new Error('Event not found');
    }

    const eventFeedbacks = eventFound.feedbacks;
    const feedbacksRemovedSameUser = eventFeedbacks.filter(f => f.username !== feedback.username);
    const feedbackToAdd: EventFeedback = {
      username: feedback.username,
      rating: feedback.rating,
      comment: feedback.comment,
    };
    const newFeedbacks = feedbacksRemovedSameUser.concat(feedbackToAdd);

    const result = await EventModel.findByIdAndUpdate(
      eventId,
      { feedbacks: newFeedbacks },
      { new: true },
    );

    if (!result) {
      throw new Error('Add feedback failed');
    }

    return result;
  } catch (error) {
    return { error: `Error adding feedback: ${error}` };
  }
};

/**
 * Mark the event of given ID as canceled.
 * @param eventId - ID of an event object to cancel.
 * @return {Promise<EventResponse>} - Resolves with an updated event object, or an error.
 */
export const cancelEvent = async (eventId: string): Promise<EventResponse> => {
  try {
    const result = await EventModel.findByIdAndUpdate(eventId, { canceled: true }, { new: true });

    if (!result) {
      throw new Error('Cancel failed');
    }

    return result;
  } catch (error) {
    return { error: `Error deleting from RSVP list: ${error}` };
  }
};
