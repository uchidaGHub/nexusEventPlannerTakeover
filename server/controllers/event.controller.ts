import express, { Response, Request, Router } from 'express';
import {
  EventRequest,
  EventUpdateRequest,
  EventIdRequest,
  EventRSVPRequest,
  Event,
  EventUpdate,
  GetEventsByUserRequest,
  AddFeedbackRequest,
} from '../types/types';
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
} from '../services/event.service';

const eventController = () => {
  const router: Router = express.Router();

  /**
   * Validates the request body contains all required fields for an event.
   * @param req The incoming request containing event data.
   * @returns `true` if body contains valid fields; otherwise, `false`.
   */
  const isEventBodyValid = (req: EventRequest): boolean =>
    !!req.body &&
    !!req.body.title &&
    req.body.title.trim() !== '' &&
    !!req.body.description &&
    req.body.description.trim() !== '' &&
    !!req.body.capacity &&
    req.body.capacity >= 5 &&
    !!req.body.eventStartDate &&
    !!req.body.eventEndDate &&
    new Date(req.body.eventStartDate) < new Date(req.body.eventEndDate) &&
    !!req.body.community &&
    !!req.body.hostUser &&
    !!req.body.location &&
    !!req.body.category &&
    !!req.body.listKeywords &&
    !!req.body.visibility &&
    (req.body.visibility === 'public' ||
      req.body.visibility === 'protected' ||
      req.body.visibility === 'private');

  /**
   * Validates the RSVP request contains userId in its body.
   * @param req The RSVP request to validate.
   * @returns true, if request contains userId in its body. False, if not.
   */
  const isEventRSVPRequestValid = (req: EventRSVPRequest): boolean =>
    !!req.body && !!req.body.userId && req.body.userId.trim() !== '';

  /**
   * Validates the add feedback request contains username, rating, and comment in its body.
   * @param req The add feedback request to validate.
   * @returns true, if request contains required fields in its body. False, if not.
   */
  const isAddFeedbackRequestValid = (req: AddFeedbackRequest): boolean =>
    (!!req.body &&
      !!req.body.username &&
      req.body.username.trim() !== '' &&
      !!req.body.rating &&
      req.body.rating >= 1 &&
      req.body.rating <= 5 &&
      !!req.body.comment) ||
    req.body.comment === '';

  /**
   * Converts string representation of boolean value to boolean object.
   * @param strBool The string representation of boolean value.
   * @returns true, if strBool = 'true'; false, if strBool = 'false'.
   * @throws Error if strBool is neither 'true' or 'false'.
   */
  const strToBool = (strBool: string): boolean => {
    if (strBool === 'true') {
      return true;
    }
    if (strBool === 'false') {
      return false;
    }
    throw new Error('Invalid string value.');
  };

  /**
   * Handles the creation of a new event.
   * @param req The request containing event details.
   * @param res The response, either returning the created event or an error.
   * @returns A promise resolving to void.
   */
  const createEvent = async (req: EventRequest, res: Response): Promise<void> => {
    if (!isEventBodyValid(req)) {
      res.status(400).send('Invalid event body');
      return;
    }

    const requestEvent = req.body;

    const eventToCreate: Event = {
      ...requestEvent,
      eventStartDate: new Date(requestEvent.eventStartDate),
      eventEndDate: new Date(requestEvent.eventEndDate),
      hostedDate: new Date(),
      listRSVPUsers: [req.body.hostUser],
      feedbacks: [],
      community: requestEvent.community.toString(),
      canceled: false,
    };

    try {
      const result = await saveEvent(eventToCreate);

      if ('error' in result) {
        throw new Error(result.error);
      }

      res.status(200).json(result);
    } catch (error) {
      res.status(500).send(`Error when saving event: ${error}`);
    }
  };

  /**
   * Updates an event's details.
   * @param req The request containing ID of an event to update and updated fields.
   * @param res The response, containing the update or returning an error.
   * @returns A promice resolving to void.
   */
  const updateEventDetails = async (req: EventUpdateRequest, res: Response): Promise<void> => {
    try {
      if (!isEventBodyValid(req)) {
        res.status(400).send('Invalid event update request');
        return;
      }

      const { eventId } = req.params;
      const update: EventUpdate = {
        ...req.body,
        eventStartDate: new Date(req.body.eventStartDate),
        eventEndDate: new Date(req.body.eventEndDate),
      };

      const updatedEvent = await updateEvent(eventId, update);

      if ('error' in updatedEvent) {
        throw new Error(updatedEvent.error);
      }

      res.status(200).json(updatedEvent);
    } catch (error) {
      res.status(500).send(`Error when updating event: ${error}`);
    }
  };

  /**
   * Recieves an event by its ID.
   * @param req The request contining a ID of an event to recieve.
   * @param res The response object to sent the result.
   * @returns {Promise<void>} A promise that resolves with recieved event with the given ID.
   * @throws {Error} Throws an error if the event retrieval fails.
   */
  const getEvent = async (req: EventIdRequest, res: Response): Promise<void> => {
    const { eventId } = req.params;

    try {
      const foundEvent = await getEventById(eventId);

      if ('error' in foundEvent) {
        throw new Error(foundEvent.error);
      }

      res.json(foundEvent);
    } catch (err) {
      res.status(500).send(`Error retrieving event: ${err}`);
    }
  };

  /**
   * Add user to the RSVP list of an event.
   * @param req The request contining a user to add to RSVP list, and ID of an event to add user to.
   * @param res The response object to sent the result.
   * @returns {Promise<void>} A promise that resolves with updated event with the given ID.
   * @throws {Error} Throws an error if the event retrieval fails.
   */
  const rsvpToEvent = async (req: EventRSVPRequest, res: Response): Promise<void> => {
    if (!isEventRSVPRequestValid(req)) {
      res.status(400).send('Event RSVP request not valid');
      return;
    }

    const { eventId } = req.params;
    const { userId } = req.body;

    try {
      const result = await addUserToRSVPList(eventId, userId);

      if ('error' in result) {
        throw new Error(result.error);
      }

      res.json(result);
    } catch (err) {
      res.status(500).send(`Error RSVP user: ${err}`);
    }
  };

  /**
   * Remove user from the RSVP list of an event.
   * @param req The request contining a user to remove from RSVP list, and ID of an event to remove user from.
   * @param res The response object to sent the result.
   * @returns {Promise<void>} A promise that resolves with updated event with the given ID.
   * @throws {Error} Throws an error if the event retrieval fails.
   */
  const cancelRSVP = async (req: EventRSVPRequest, res: Response): Promise<void> => {
    if (!isEventRSVPRequestValid(req)) {
      res.status(400).send('Event RSVP request not valid');
      return;
    }

    const { eventId } = req.params;
    const { userId } = req.body;

    try {
      const result = await removeUserFromRSVPList(eventId, userId);

      if ('error' in result) {
        throw new Error(result.error);
      }

      res.json(result);
    } catch (err) {
      res.status(500).send(`Error RSVP user: ${err}`);
    }
  };

  /**
   * Retrieves all events in the database, that are not started yet.
   * Ordered from earliest to latest of start datetime. Does not show events that are 'private'.
   * @param req The request object.
   * @param res The response object to send the result.
   * @returns {Promise<void>} A promise that resolves with void.
   */
  const getEventsRoute = async (req: Request, res: Response): Promise<void> => {
    const communityId = req.query.communityId as string | undefined;
    const events = await getEvents(communityId);
    res.json(events);
  };

  /**
   * Retrieves all events in the database which user of given userID is signed up for.
   * Ordered from earliest to latest of start datetime.
   * @param req The request containing userID.
   * @param res The response object to send the result.
   * @returns {Promise<void>} A promise that resolves with void.
   */
  const getEventsByUserRoute = async (
    req: GetEventsByUserRequest,
    res: Response,
  ): Promise<void> => {
    try {
      const { userId, includeCompleted } = req.params;
      const includeCompletedBool = strToBool(includeCompleted);
      const events = await getEventsByUser(userId, includeCompletedBool);
      res.json(events);
    } catch (error) {
      res.status(400).send(`Invalid includeCompletedValue: ${req.params.includeCompleted}`);
    }
  };

  /**
   * Add feedback to the event of given ID. If there are already a feedback given by the
   * same user, override its score and comment with provided one.
   * @param req The request containing event ID in its param, and feedback object in its body.
   * @param res The response object to send the result.
   * @returns {Promise<void>} A promise that resolves with void.
   */
  const addFeedbackToEvent = async (req: AddFeedbackRequest, res: Response): Promise<void> => {
    if (!isAddFeedbackRequestValid(req)) {
      res.status(400).send('Add feedback request not valid');
      return;
    }

    try {
      const { eventId } = req.params;
      const feedback = req.body;

      const updatedEvent = await addFeedback(eventId, feedback);

      if ('error' in updatedEvent) {
        throw new Error(updatedEvent.error);
      }

      res.json(updatedEvent);
    } catch (err) {
      res.status(500).send(`Error adding feedback: ${err}`);
    }
  };

  /**
   * Mark the event of given ID as 'canceled'.
   * @param req The request containing event ID in its param.
   * @param res The response object to send the result.
   * @returns {Promise<void>} A promise that resolves with void.
   */
  const cancelEventRoute = async (req: EventIdRequest, res: Response): Promise<void> => {
    const { eventId } = req.params;

    try {
      const result = await cancelEvent(eventId);

      if ('error' in result) {
        throw new Error(result.error);
      }

      res.json(result);
    } catch (err) {
      res.status(500).send(`Error cancelling event: ${err}`);
    }
  };

  router.post('/createEvent', createEvent);
  router.patch('/:eventId/updateEvent', updateEventDetails);
  router.get('/getEvent/:eventId', getEvent);
  router.post('/:eventId/rsvpUser', rsvpToEvent);
  router.post('/:eventId/cancelRSVP', cancelRSVP);
  router.get('/getUpcomingEvents', getEventsRoute);
  router.get(
    '/getEventsByUser/user=:userId&includeCompleted=:includeCompleted',
    getEventsByUserRoute,
  );
  router.post('/:eventId/addFeedback/', addFeedbackToEvent);
  router.post('/:eventId/cancel', cancelEventRoute);

  return router;
};

export default eventController;
