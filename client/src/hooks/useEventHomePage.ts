import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import {
  getEventById,
  addUserToRSVPList,
  removeUserFromRSVPList,
  cancelEvent,
} from '../services/eventService';
import { getCommunityById } from '../services/communityService';
import useUserContext from './useUserContext';
import { Event, EventFeedback } from '../types/types';

/**
 * A custom hook that sets information displayed onto the event home page of given event,
 * and handles users interaction with components such as RSVP, cancel, and edit.
 *
 * @param eventId - ID referring to the event to display on this page. User's interactions
 * will be handled with this event.
 * @returns {Object} An object containing:
 * - title, description, location, hostUser: same as original event interface.
 * - eventStartDate, eventEndDate, hostedDate: same as original event interface, but in string format.
 * - isMultipleDays: 'true', if eventStartDate and eventEndDate are different.
 * - eventDate: date of the start of an event.
 * - startTime: starting time of the event.
 * - endTime: end time of the event.
 * - categories: same as listCategories in the event interface.
 * - keywords: same as listKeywords in the event interface.
 * - numRSVPUsers: number of users currently in the RSVP list of this event.
 * - numAvaliableSpots: event capacity - numRSVPUsers.
 * - loading: true, if currently waiting for service response to retrieve event data.
 * - err: error string when server has failed to retrieve event data.
 */
const useEventHomePage = (eventId: string) => {
  // Retrieves username of currently accessing user.
  const { username } = useUserContext().user;

  // Attributes same as original event interface.
  const [event, setEvent] = useState<Event | null>(null);
  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [location, setLocation] = useState<string>('');
  const [hostUser, setHostUser] = useState<string>('');
  const [communityId, setCommunityId] = useState<string>('');
  const [listRSVPUsers, setListRSVPUsers] = useState<string[]>([]);
  const [feedbacks, setFeedbacks] = useState<EventFeedback[]>([]);

  // Community data obtained from community ID
  const [communityName, setCommunityName] = useState<string>('');

  // Attributes same as original event interface, but in string format
  const [eventStartDate, setEventStartDate] = useState<string>('');
  const [eventEndDate, setEventEndDate] = useState<string>('');
  const [hostedDate, setHostedDate] = useState<string>('');

  /**
   * Attributes based on event start and end dates.
   * - isMultipleDays: 'true', if eventStartDate and eventEndDate are different.
   * - eventDate: date of the start of an event.
   * - startTime: starting time of the event.
   * - endTime: end time of the event.
   */
  const [isMultipleDays, setIsMultipleDays] = useState<boolean>(false);
  const [eventDate, setEventDate] = useState<string>('');
  const [startTime, setStartTime] = useState<string>('');
  const [endTime, setEndTime] = useState<string>('');

  /**
   * Attributes based on other event fields.
   * - categories: same as listCategories in the event interface.
   * - keywords: same as listKeywords in the event interface.
   * - numRSVPUsers: number of users currently in the RSVP list of this event.
   * - numAvaliableSpots: event capacity - numRSVPUsers.
   */
  const [category, setCategory] = useState<string>('');
  const [keywords, setKeywords] = useState<string[]>([]);
  const [numRSVPUsers, setNumRSVPUsers] = useState<number>(0);
  const [numAvaliableSpots, setNumAvaliableSpots] = useState<number>(0);

  /**
   * In charge of displaying events loading status.
   * - loading: true, if currently waiting for service response to retrieve event data.
   * - err: error string when server has failed to retrieve event data.
   */
  const [loading, setLoading] = useState<boolean>(false);
  const [err, setErr] = useState<string | undefined>(undefined);

  // Navigate to other pages.
  const navigate = useNavigate();

  /**
   * Message to be displayed on the event interaction button. One of:
   * - 'RSVP to Event': if current user is not in event's RSVP list.
   * - 'Cancel RSVP': if current user is in event's RSVP list.
   * - 'Edit this event': if current user is host of this event.
   */
  const [buttonText, setButtonText] = useState<'RSVP to Event' | 'Cancel RSVP' | 'Edit This Event'>(
    'RSVP to Event',
  );

  // Displays user status of RSVP to events after user has RSVPed or left from the event.
  const [rsvpStatus, setRsvpStatus] = useState<string>('');

  // Displays wether events start time is after or before current moment.
  const [eventStatus, setEventStatus] = useState<'upcoming' | 'ongoing' | 'finished' | 'canceled'>(
    'upcoming',
  );

  // Boolean value. True, if showing list of RSVP users. False, if not.
  const [showRSVPUsers, setShowRSVPUsers] = useState<boolean>(false);

  // True, if displaying event interaction button, false, if not.
  // If false for upcoming events, also displays reason why user cannot RSVP.
  const [displayButton, setDisplayButton] = useState<boolean>(false);
  const [buttonDisableReason, setButtonDisableReason] = useState<string>('');

  // True, if displaying rating section (where user can give feedback to this event), or
  // rating viewer (where user can see given feedbacks). False, if not.
  const [displayRatingSection, setDisplayRatingSection] = useState<boolean>(false);
  const [displayRatingViewer, setDisplayRatingViewer] = useState<boolean>(false);

  // Show notification sender where host user can send notifications to RSVPed users.
  const [showNotificationSender, setShowNotificationSender] = useState<boolean>(false);

  useEffect(() => {
    /**
     * Fetches event data. Including displaying event details and necessary buttons
     * sp that users can interact with this event.
     */
    const fetchEvent = async () => {
      try {
        // Set loading = true while recieving event data from server.
        setLoading(true);

        // Recieve event data.
        const eventData = await getEventById(eventId);
        setEvent(eventData);

        // Recieve community data
        setCommunityId(eventData.community);
        const communityData = await getCommunityById(eventData.community);
        setCommunityName(communityData.title);
        const obtainedCommunityMembers = communityData.members.map(m => m.user.username);

        // Set basic attributes of recieved events
        setTitle(eventData.title);
        setDescription(eventData.description);
        setLocation(eventData.location);
        setHostUser(eventData.hostUser);
        setEventStartDate(format(eventData.eventStartDate, 'MM/dd/yyyy HH:mm'));
        setEventEndDate(format(eventData.eventEndDate, 'MM/dd/yyyy HH:mm'));
        setIsMultipleDays(
          format(eventData.eventStartDate, 'MM/dd/yyyy') !==
            format(eventData.eventEndDate, 'MM/dd/yyyy'),
        );
        setEventDate(format(eventData.eventStartDate, 'MM/dd/yyyy'));
        setStartTime(format(eventData.eventStartDate, 'HH:mm'));
        setEndTime(format(eventData.eventEndDate, 'HH:mm'));
        setHostedDate(format(eventData.hostedDate, 'MM/dd/yyyy HH:mm'));
        setCategory(eventData.category);
        setKeywords(eventData.listKeywords);
        setNumRSVPUsers(eventData.listRSVPUsers.length);
        setNumAvaliableSpots(eventData.capacity - eventData.listRSVPUsers.length);
        setListRSVPUsers(eventData.listRSVPUsers);

        // Set text on event interaction button based on user's status with this event.
        if (username === eventData.hostUser) {
          setButtonText('Edit This Event');
        } else if (eventData.listRSVPUsers.find(u => u === username)) {
          setButtonText('Cancel RSVP');
        }

        const today = new Date();

        /**
         * Checks if given username exists as member of the community of given ID.
         * @param usernameToCheck Username to check existence in the community.
         * @returns True, if given username exists in the community of given ID. False, if not.
         */
        const userInCommunity = (usernameToCheck: string): boolean =>
          obtainedCommunityMembers.some(m => m === usernameToCheck);

        /**
         * Configures wether or not to display event interaction buttons.
         */
        const buttonDisplay = () => {
          // Never display if the event is over or canceled. Reason will also not be shown by convention.
          if (new Date(eventData.eventStartDate) <= today || eventData.canceled) {
            setButtonDisableReason('');
            return false;
          }

          // For upcoming events:
          // Always display for host users.
          if (username === eventData.hostUser) {
            setButtonDisableReason('');
            return true;
          }

          // Always display if user is already RSVP'ed for this event.
          if (eventData.listRSVPUsers.some(user => user === username)) {
            setButtonDisableReason('');
            return true;
          }

          // Do not display, for non-community members, if event is set to be visible but only RSVP'able by community members.
          if (eventData.visibility === 'protected' && !userInCommunity(username)) {
            setButtonDisableReason('Must join community in order to RSVP for this event.');
            return false;
          }

          // For upcoming events, and user has permission to RSVP:
          // Display if events have open spots.
          if (eventData.listRSVPUsers.length < eventData.capacity) {
            setButtonDisableReason('');
            return true;
          }

          setButtonDisableReason('This event is full.');
          return false;
        };

        setDisplayButton(buttonDisplay());
        setShowNotificationSender(false);

        /**
         * Set completion status message about event date. For completed events, also display
         * rating section for non-host users, and rating viewer for host-users.
         */
        if (eventData.canceled) {
          setEventStatus('canceled');
          setDisplayRatingViewer(false);
          setDisplayRatingSection(false);
        } else if (
          new Date(eventData.eventStartDate) <= today &&
          new Date(eventData.eventEndDate) >= today
        ) {
          setEventStatus('ongoing');
          setDisplayRatingViewer(false);
          setDisplayRatingSection(false);
        } else if (new Date(eventData.eventEndDate) < today) {
          setEventStatus('finished');

          if (username === eventData.hostUser) {
            setDisplayRatingViewer(true);
            setDisplayRatingSection(false);
          } else {
            setDisplayRatingViewer(false);
            setDisplayRatingSection(true);
          }
        } else {
          setEventStatus('upcoming');
          setDisplayRatingViewer(false);
          setDisplayRatingSection(false);
        }

        setRsvpStatus('');
        setFeedbacks(eventData.feedbacks);
        setShowRSVPUsers(false);
      } catch (error) {
        setErr(`Failed to recieve event data, ${(error as Error).message}`);
      } finally {
        setLoading(false);
      }
    };

    fetchEvent();
  }, [username, eventId]);

  useEffect(() => {
    /**
     * Updates homepage display of event details when current user RSVPed or
     * canceled this event.
     */
    const updateHomepageDisplay = async () => {
      if (!event) return;

      setNumRSVPUsers(event.listRSVPUsers.length);
      setNumAvaliableSpots(event.capacity - event.listRSVPUsers.length);

      if (event.hostUser === username) {
        setButtonText('Edit This Event');
      } else if (event.listRSVPUsers.find(u => u === username)) {
        setButtonText('Cancel RSVP');
      } else {
        setButtonText('RSVP to Event');
      }
    };

    updateHomepageDisplay();
  }, [username, event]);

  /**
   * Handles the click on 'show/hide users attending' button.
   */
  const toggleShowRSVPUsers = () => {
    setShowRSVPUsers(!showRSVPUsers);
  };

  /**
   * Handles the click on the host user. Navigate user to the profile page of that user.
   */
  const handleUserClick = (userNavigateTo: string): void => {
    navigate(`/user/${userNavigateTo}`);
  };

  /**
   * Handles the click on the community name. Navigate user to the community page.
   */
  const handleCommunityClick = (communityNavigateTo: string): void => {
    navigate(`/communities/${communityNavigateTo}`);
  };

  /**
   * Handles the click on show notification sender button, where host user can send or hide notification sender.
   */
  const toggleShowNotificationSender = () => {
    setShowNotificationSender(!showNotificationSender);
  };

  /**
   * Handles the click on the event interaction button.
   * If the clicked user is a host user, navigate to the event edit page.
   * If the clicked user is a user in the RSVP list, cancel RSVP for this event.
   * If the clicked user is a user not in the RSVP list, RSVP this user to this event.
   */
  const handleEventInteraction = async () => {
    if (buttonText === 'Edit This Event') {
      navigate(`/events/edit/${eventId}`);
    } else if (buttonText === 'RSVP to Event') {
      try {
        const newEvent = await addUserToRSVPList(eventId, username);
        setEvent(newEvent);
        setRsvpStatus('You are attending this event!');
      } catch (error) {
        setErr('Failed to RSVP');
      }
    } else if (buttonText === 'Cancel RSVP') {
      try {
        const newEvent = await removeUserFromRSVPList(eventId, username);
        setEvent(newEvent);
        setRsvpStatus('You are no longer attending this event.');
      } catch (error) {
        setErr('Failed to cancel');
      }
    }
  };

  /**
   * Handles event cancellation when user clicked on cencel button.
   */
  const handleCancelEvent = async () => {
    try {
      await cancelEvent(eventId);
      setRsvpStatus('This event is canceled.');
    } catch (error) {
      setErr('Failed to cancel');
    }
  };

  return {
    title,
    description,
    location,
    hostUser,
    eventStartDate,
    eventEndDate,
    isMultipleDays,
    eventDate,
    startTime,
    endTime,
    hostedDate,
    category,
    keywords,
    numRSVPUsers,
    numAvaliableSpots,
    communityId,
    communityName,
    loading,
    err,
    handleUserClick,
    handleCommunityClick,
    buttonText,
    handleEventInteraction,
    rsvpStatus,
    eventStatus,
    showRSVPUsers,
    listRSVPUsers,
    toggleShowRSVPUsers,
    displayButton,
    buttonDisableReason,
    displayRatingSection,
    displayRatingViewer,
    feedbacks,
    showNotificationSender,
    toggleShowNotificationSender,
    handleCancelEvent,
  };
};

export default useEventHomePage;
