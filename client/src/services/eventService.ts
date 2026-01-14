import axios from 'axios';
import { EventCredentials, DatabaseEvent, EventFeedback } from '../types/types';
import api from './config';

const EVENT_API_URL = `${process.env.REACT_APP_SERVER_URL}/event`;
/**
 * Sends a POST request to create a new event.
 *
 * @param event - The event to create.
 * @returns {Promise<Event>} The newly created event object.
 * @throws {Error} If an error occurs during the event creation process.
 */
const createEvent = async (event: EventCredentials): Promise<DatabaseEvent> => {
  try {
    const { data } = await api.post(`${EVENT_API_URL}/createEvent`, event);
    return data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(`Error while creating event: ${error.response.data}`);
    } else {
      throw new Error('Error while creating event');
    }
  }
};

/**
 * Updates the event details.
 * @param eventId - The unique ID refering to the event to update.
 * @param update - New attributes of event to update to.
 * @returns A promise that resolves to the updated event data.
 * @throws {Error} If the event update request is uncussesful.
 */
const updateEvent = async (eventId: string, update: EventCredentials): Promise<DatabaseEvent> => {
  const { data, status } = await api.patch(`${EVENT_API_URL}/${eventId}/updateEvent`, update);

  if (status !== 200) {
    throw new Error('Error updating event');
  }

  return data;
};

/**
 * Get the event of given ID.
 * @param eventId - The unique ID referencing to the event to recieve.
 * @returns A promise that resolves to the recieved event of given ID.
 * @throws {Error} If event of given ID does not exist in the database.
 */
const getEventById = async (eventId: string): Promise<DatabaseEvent> => {
  const { data, status } = await api.get(`${EVENT_API_URL}/getEvent/${eventId}`);

  if (status !== 200) {
    throw new Error(`Error when getting event, ${status}`);
  }

  return data;
};

/**
 * Add username to the event's RSVP list.
 * @param eventId - The unique ID referencing to the event to add user to.
 * @param userId - The username of an user to add.
 * @returns A promise that resolves to the recieved event of given ID with new user added to its list.
 * @throws {Error} If rsvpUser fails.
 */
const addUserToRSVPList = async (eventId: string, userId: string): Promise<DatabaseEvent> => {
  const { data, status } = await api.post(`${EVENT_API_URL}/${eventId}/rsvpUser`, { userId });

  if (status !== 200) {
    throw new Error('Error when adding user to RSVP list');
  }

  return data;
};

/**
 * Remove username from the event's RSVP list.
 * @param eventId - The unique ID referencing to the event to remove user from.
 * @param userId - The username of an user to remove.
 * @returns A promise that resolves to the recieved event of given ID with the user removed.
 * @throws {Error} If cancelRSVP fails.
 */
const removeUserFromRSVPList = async (eventId: string, userId: string): Promise<DatabaseEvent> => {
  const { data, status } = await api.post(`${EVENT_API_URL}/${eventId}/cancelRSVP`, { userId });

  if (status !== 200) {
    throw new Error('Error when removing user from RSVP list');
  }

  return data;
};

/**
 * Get list of all upcoming events in the database, sorted in order from earliest start date.
 * @param communityId Optional community ID to filter events by
 * @returns A promise that resolves to the array of events.
 */
const getEvents = async (communityId?: string): Promise<DatabaseEvent[]> => {
  const url = communityId
    ? `${EVENT_API_URL}/getUpcomingEvents?communityId=${communityId}`
    : `${EVENT_API_URL}/getUpcomingEvents`;

  const { data, status } = await api.get(url);

  if (status !== 200) {
    throw new Error('Error when getting events');
  }

  return data;
};

/**
 * Get list of all events in the database that has given username as its RSVP list,
 * sorted in order from earliest start date.
 * @param userId - The username of an user that will be checked to be in RSVP lists.
 * @returns A promise that resolves to the array of events.
 */
const getEventsByUser = async (
  userId: string,
  includeCompletedEvents: boolean,
): Promise<DatabaseEvent[]> => {
  const { data, status } = await api.get(
    `${EVENT_API_URL}/getEventsByUser/user=${userId}&includeCompleted=${includeCompletedEvents}`,
  );

  if (status !== 200) {
    throw new Error('Error when getting events by username');
  }

  return data;
};

/**
 * Add rating to the event of given ID. If there are already a feedback given by the
 * same user, override its score and comment with provided one.
 * @param eventId - The event to give feedback to.
 * @param feedback - The feedback to provide. Contains user, score out of 5, and comment.
 * @returns A promise that resolves to the updated events.
 */
const addFeedback = async (eventId: string, feedback: EventFeedback): Promise<DatabaseEvent> => {
  const { data, status } = await api.post(`${EVENT_API_URL}/${eventId}/addFeedback/`, feedback);

  if (status !== 200) {
    throw new Error('Error adding feedback');
  }

  return data;
};

/**
 * Mark the event of given ID as 'canceled'.
 * @param eventId ID of an event to mark as 'canceled'.
 * @returns A promise that resolves to the updated events.
 */
const cancelEvent = async (eventId: string): Promise<DatabaseEvent> => {
  const { data, status } = await api.post(`${EVENT_API_URL}/${eventId}/cancel/`);

  if (status !== 200) {
    throw new Error('Error cancelling event');
  }

  return data;
};

export {
  createEvent,
  updateEvent,
  getEventById,
  addUserToRSVPList,
  removeUserFromRSVPList,
  getEvents,
  getEventsByUser,
  addFeedback,
  cancelEvent,
};
