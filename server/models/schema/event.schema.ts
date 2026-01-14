import { Schema } from 'mongoose';

/**
 * Mongoose schema for event feedbacks.
 * Stores user feedback for each events. Each feedback consists of:
 * - `username`: Username of the user who left the feedback.
 * - `rating`: Rating of 1 to 5 which the user has given to this event.
 * - `comment`: Comment which this user left about this event.
 */
const eventFeedbackSchema = new Schema(
  {
    username: {
      type: String,
    },
    rating: {
      type: Number,
    },
    comment: {
      type: String,
    },
  },
  {
    collection: 'EventFeedback',
  },
);

/**
 * Mongoose schema for Event collection.
 *
 * This schema defines the structure for storing events in the database.
 * Each User includes the following fields:
 * - `title`: The title of the event.
 * - `description`: The description of the event.
 * - `location`: The location of the event.
 * - `hostUser`: Username of the user who hosted this event.
 * - `eventStartDate`: Date of when this event is starting.
 * - `eventEndDate`: Date of when this event is ending.
 * - `capacity`: Maximum number of users who can be signed up to attend at the same time.
 * - `hostedDate`: Date of when this event was added to the database.
 * - `community`: Community ID referencing to the community this event is associated with.
 * - `listCategories`: List of categories associated with this event.
 * - `listKeywords`: List of keywords associated with this event.
 * - `listRSVPUsers`: List of users who are currently signed up to attend this event.
 * - `visibility`: Visibility of the event, represented as string.
 * - `feedbacks`: List of feedbacks given by other users. Only avaliable after the event is over.
 * - `canceled`: True, if this event is canceled.
 */

const eventSchema = new Schema(
  {
    title: {
      type: String,
    },
    description: {
      type: String,
    },
    location: {
      type: String,
    },
    hostUser: {
      type: String,
    },
    eventStartDate: {
      type: Date,
    },
    eventEndDate: {
      type: Date,
    },
    capacity: {
      type: Number,
      range: {
        min: { type: Number, min: 5 },
      },
    },
    hostedDate: {
      type: Date,
    },
    community: {
      type: String,
    },
    category: {
      type: String,
    },
    listKeywords: [
      {
        type: String,
      },
    ],
    listRSVPUsers: [
      {
        type: String,
      },
    ],
    visibility: {
      type: String,
    },
    feedbacks: {
      type: [eventFeedbackSchema],
    },
    canceled: {
      type: Boolean,
    },
  },
  {
    collection: 'Event',
  },
);

export default eventSchema;
