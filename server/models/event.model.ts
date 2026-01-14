import mongoose, { Model } from 'mongoose';
import eventSchema from './schema/event.schema';
import { DatabaseEvent } from '../types/types';

/**
 * Mongoose model for the Event collection.
 *
 * @type {Model<DatabaseEvent>}
 */

const EventModel: Model<DatabaseEvent> = mongoose.model<DatabaseEvent>('Event', eventSchema);

export default EventModel;
