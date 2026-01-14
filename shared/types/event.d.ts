import { Request } from 'express';
import { ObjectId } from 'mongodb';

/**
 * Represents event credential for event creation/edit.
 * - `title`: The title of the event.
 * - `description`: The description of the event.
 * - `location`: The location of the event.
 * - `hostUser`: Username of the user who hosted this event.
 * - `eventStartDate`: Date of when this event is starting.
 * - `eventEndDate`: Date of when this event is ending.
 * - `capacity`: Maximum number of users who can be signed up to attend at the same time.
 * - `community`: ID of the community this event is associated with.
 * - `category`: Category associated with this event.
 * - `listKeywords`: List of keywords associated with this event.
 * - `visibility`: Visibility of the event. One of:
 *    'public': The event is visible and can be joined by everyone.
 *    'protected': The event is visible but can only be joined by users the community.
 *    'private': The event is not visible in the search page.
 */
export interface EventCredentials {
  title: string;
  description: string;
  location: string;
  hostUser: string;
  eventStartDate: string;
  eventEndDate: string;
  capacity: number;
  community: string;
  category: string;
  listKeywords: string[];
  visibility: 'public' | 'protected' | 'private';
}

/**
 * Represents a Event Update interface which stores all necessary informations
 * to make update on the event, according to informations provided by user.
 * Fields are same as EventCredentials, except eventStartDate and eventEndDate
 * are actual Date objects
 */
export interface EventUpdate extends Omit<EventCredentials, 'community' | 'hostUser'> {
  eventStartDate: Date;
  eventEndDate: Date;
}

/**
 * Interface which represents user's feedback of each events.
 * - `username`: name of the user of this feedback
 * - `rating`: Rating given by this user.
 * - `comment`: Comment given by this user.
 */
export interface EventFeedback {
  username: string;
  rating: number;
  comment: string;
}

/**
 * Represents a Events associated with a community, that is hosted by the user.
 * Users can sign up to attend the event.
 * - `title`: The title of the event.
 * - `description`: The description of the event.
 * - `location`: The location of the event.
 * - `hostUser`: Username of the user who hosted this event.
 * - `eventStartDate`: Date of when this event is starting.
 * - `eventEndDate`: Date of when this event is ending.
 * - `capacity`: Maximum number of users who can be signed up to attend at the same time.
 * - `hostedDate`: Date of when this event was added to the database.
 * - `community`: Community this event is associated with.
 * - `category`: Category associated with this event.
 * - `listKeywords`: List of keywords associated with this event.
 * - `listRSVPUsers`: List of users who are currently signed up to attend this event.
 * - `visibility`: Visibility of the event.
 * - `feedbacks`: List of feedbacks given by other users. Only avaliable for completed events.
 * - `canceled`: True, if this event is canceled.
 */
export interface Event extends EventCredentials {
  eventStartDate: Date;
  eventEndDate: Date;
  hostedDate: Date;
  listRSVPUsers: string[];
  feedbacks: EventFeedback[];
  canceled: boolean;
}

/**
 * Represents a Event stored in the database.
 * - `_id`: Unique identifier for the event.
 * - `title`: The title of the event.
 * - `description`: The description of the event.
 * - `location`: The location of the event.
 * - `hostUser`: Username of the user who hosted this event.
 * - `eventStartDate`: Date of when this event is starting.
 * - `eventEndDate`: Date of when this event is ending.
 * - `capacity`: Maximum number of users who can be signed up to attend at the same time.
 * - `hostedDate`: Date of when this event was added to the database.
 * - `community`: Object ID referencing the community this event is associated with.
 * - `category`: Category associated with this event.
 * - `listKeywords`: List of keywords associated with this event.
 * - `listRSVPUsers`: List of users who are currently signed up to attend this event.
 * - `visibility`: Visibility of the event.
 */
export interface DatabaseEvent extends Event {
  _id: ObjectId;
  hostedDate: Date;
  listRSVPUsers: string[];
  feedbacks: EventFeedback[];
}

/**
 * Express request for event creation, containing event details.
 * - `title`: The title of the event.
 * - `description`: The description of the event.
 * - `location`: The location of the event.
 * - `hostUser`: Username of the user who hosted this event.
 * - `eventStartDate`: Date of when this event is starting.
 * - `eventEndDate`: Date of when this event is ending.
 * - `capacity`: Maximum number of users who can be signed up to attend at the same time.
 * - `community`: Object ID referencing the community this event is associated with.
 * - `category`: Category associated with this event.
 * - `listKeywords`: List of keywords associated with this event.
 */
export interface EventRequest extends Request {
  body: EventCredentials;
}

/**
 * Express request which requires event ID.
 * - `params`: contains ID of an event to recieve.
 */
export interface EventIdRequest extends Request {
  params: {
    eventId: string;
  };
}

/**
 * Express request for event update, containing event ID and new details.
 * - `params`: contains ID of an event to update.
 * - `body`: contains new detail of the event. Same as EventRequest.
 */
export interface EventUpdateRequest extends EventRequest, EventIdRequest {
  // params: eventId, body: eventRequest
}

/**
 * Express request for recieving events based on userId. Also contains wether or not to
 * include events that are completed.
 * - `userId`: contains userId.
 * - `includeCompleted`: Wether to include completed events or not in the returned list.
 */
export interface GetEventsByUserRequest {
  params: {
    userId: string;
    includeCompleted: 'true' | 'false';
  };
}

/**
 * Express request for RSVP new user to the event or remove user from it.
 * RSVP or remove user of given ID to/from an event of given ID.
 * - `params`: contains ID of an event to RSVP user to.
 * - `body`: contains ID of an user to RSVP.
 */
export interface EventRSVPRequest extends EventIdRequest {
  body: {
    userId: string;
  };
}

/**
 * Express request for adding feedback for event. Add feedback to event of given ID.
 * Must contain:
 * - username: Name of the user to leave this feedback.
 * - rating: Score from 1 to 5.
 * - comment: Comment given by this user. Empty comment is allowed.
 */
export interface AddFeedbackRequest extends EventIdRequest {
  body: EventFeedback;
}

/**
 * A type representing the possible responsed for an Event operation.
 * - Either a `DatabaseEvent` object or an error message.
 */
export type EventResponse = DatabaseEvent | { error: string };
