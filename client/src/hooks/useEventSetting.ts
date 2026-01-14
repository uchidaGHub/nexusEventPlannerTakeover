import { ChangeEvent, useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { format } from 'date-fns';
import useUserContext from './useUserContext';
import { createEvent, updateEvent, getEventById } from '../services/eventService';
import { EventCredentials } from '../types/types';

/**
 * Custom hook to manage event creation/edit logic, including setting/resetting event attributes such as
 * title, description, location, date, etc.
 *
 * @param eventId - ID reffering to the event object to update. Or, null if creating new event.
 *  - handleInputChange: Function to handle changes in input fields.
 *  - handleSubmit: Function to handle form submission.
 *  - handleCancel: Function to handle cancel button and navigate to appropriate page.
 */
const useEventSetting = () => {
  /**
   * Setting essential informations.
   * - username: username of the user currently viewing this page.
   * - eventId: ID of an event to update. If not provided, creating a new event.
   * - eventCommunity: ID of an community that will be associated with this event.
   */
  const { username } = useUserContext().user;
  const { eventId } = useParams<{ eventId: string | undefined }>();
  const locationState = useLocation();
  const communityId = locationState.state?.communityId;
  const [eventCommunity, setEventCommunity] = useState<string>(communityId || '');
  const navigate = useNavigate();

  /**
   * Attributes of the event.
   * - title: The current value of the title input.
   * - description: The current value of the description input.
   * - eventLocation: The current value of the location input.
   * - eventStartDate: The current value of the event start date input.
   * - eventEndDate: The current value of the event end date input.
   * - capacity: The current value of the capacity input.
   * - category: The current value of the list category input.
   * - keywords: The current value of the list keywords input.
   * - visibility: The current value of the visibility input.
   */
  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [eventLocation, setEventLocation] = useState<string>('');
  const [eventStartDate, setEventStartDate] = useState<string>('');
  const [eventEndDate, setEventEndDate] = useState<string>('');
  const [capacity, setCapacity] = useState<number>(5);
  const [category, setCategory] = useState<string>('Technology');
  const [keywords, setKeywords] = useState<string>('');
  const [visibility, setVisibility] = useState<string>('public');

  /**
   * Track status of the event fetching, creation, or update.
   * - loading: True, if currently waiting to fetch the event data.
   * - err: The current error message, if any.
   */
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string>('');

  /**
   * Stores values needed for setting up recurring events. They are only avaliable for new events, and disabled when updating events.
   * - recurrenceText: frequency of reccuring events, as a text displayed in UI.
   * - recurringDays: Actual number of days of frequency of reccuring events. If 'once', it is 0.
   * - recutrringUntil: Current value of day which this reccuring events will be held until.
   */
  const [recurrenceText, setRecurrenceText] = useState<string>('once');
  const [recurringDays, setRecurringDays] = useState<number>(0);
  const [recurringUntil, setRecurringUntil] = useState<string>('');

  /**
   * Set the value of communityId to the one given as parameter.
   */
  useEffect(() => {
    if (communityId) {
      setEventCommunity(communityId);
    }
  }, [communityId]);

  useEffect(() => {
    /**
     * If ID is provided, set the default input to same as current event attributes. If not, leave them empty.
     */
    const fetchEventData = async () => {
      if (!eventId) {
        setRecurrenceText('once');
        return;
      }

      try {
        setLoading(true);
        const event = await getEventById(eventId);
        setTitle(event.title);
        setDescription(event.description);
        setEventLocation(event.location);
        setEventStartDate(format(event.eventStartDate, 'yyyy-MM-dd HH:mm'));
        setEventEndDate(format(event.eventEndDate, 'yyyy-MM-dd HH:mm'));
        setCapacity(event.capacity);
        setEventCommunity(event.community);
        setCategory(event.category);
        setKeywords(event.listKeywords.join(';'));
        setVisibility(event.visibility);
        setErr('');
      } catch (error) {
        setErr('Error fetching event data');
      } finally {
        setLoading(false);
      }
    };

    fetchEventData();
  }, [eventId]);

  /**
   * Handles change in event attributes' text input fields.
   */
  const handleInputChange = (
    e: ChangeEvent<HTMLInputElement> | ChangeEvent<HTMLTextAreaElement>,
    field:
      | 'title'
      | 'description'
      | 'location'
      | 'eventStartDate'
      | 'eventEndDate'
      | 'capacity'
      | 'category'
      | 'keywords'
      | 'recurringUntil',
  ) => {
    const fieldText = e.target.value;

    switch (field) {
      case 'title':
        setTitle(fieldText);
        break;
      case 'description':
        setDescription(fieldText);
        break;
      case 'location':
        setEventLocation(fieldText);
        break;
      case 'eventStartDate':
        setEventStartDate(fieldText);
        break;
      case 'eventEndDate':
        setEventEndDate(fieldText);
        break;
      case 'capacity': {
        const numValue = Number(e.target.value);

        if (numValue >= 5) {
          setCapacity(numValue);
        }
        break;
      }
      case 'category':
        setCategory(fieldText);
        break;
      case 'keywords':
        setKeywords(fieldText);
        break;
      case 'recurringUntil':
        setRecurringUntil(fieldText);
        break;
      default:
        break;
    }
  };

  /**
   * Handles change on visibility value, when user selected different option.
   */
  const handleVisibilityChange = (e: ChangeEvent<HTMLSelectElement>) => {
    setVisibility(e.target.value);
  };

  /**
   * Handles change on category value, when user selected different option.
   */
  const handleCategoryChange = (e: ChangeEvent<HTMLSelectElement>) => {
    setCategory(e.target.value);
  };

  /**
   * Handles change on reccurence value, when user selected different option. Also change the number recurringDays to one that corresponds to
   * the selected option.
   */
  const handleRecurrenceChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const { value } = e.target;
    setRecurrenceText(value);

    switch (value) {
      case 'daily':
        setRecurringDays(1);
        break;
      case 'weekly':
        setRecurringDays(7);
        break;
      default:
        setRecurringDays(0);
        break;
    }
  };

  /**
   * Before submission, check if provided inputs are valid.
   */
  const validateInputs = (): boolean => {
    if (title.trim() === '') {
      setErr('Title cannot be empty');
      return false;
    }

    if (description.trim() === '') {
      setErr('Description cannot be empty');
      return false;
    }

    if (eventLocation.trim() === '') {
      setErr('Location cannot be empty');
      return false;
    }

    if (eventStartDate === '') {
      setErr('Start date cannot be empty');
      return false;
    }

    if (eventEndDate === '') {
      setErr('End date cannot be empty');
      return false;
    }

    if (new Date(eventEndDate) <= new Date(eventStartDate)) {
      setErr('End date must be strictly after the start date');
      return false;
    }

    if (new Date(eventStartDate) <= new Date()) {
      setErr('Event date cannot be in the past');
      return false;
    }

    if (
      recurrenceText !== 'once' &&
      new Date(recurringUntil).getTime() + 86400000 < new Date(eventStartDate).getTime()
    ) {
      setErr('Reccurring until date must be before event start date');
      return false;
    }

    if (!eventId && !eventCommunity) {
      setErr('Community ID is required for creating a new event');
      return false;
    }

    return true;
  };

  /**
   * Handles form submission to create/update event.
   */
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!validateInputs()) {
      return;
    }

    let listKeywords: string[] = [];

    // Convert keyword input as list of keywords.
    if (keywords.trim() !== '') {
      listKeywords = keywords.split(';').map(keyword => keyword.trim());
    }

    // Validates visibility text. THE CONDITION SHOULD ALWAYS BE TRUE.
    if (visibility !== 'public' && visibility !== 'protected' && visibility !== 'private') {
      setErr('Invalid visibility (BUG IF THIS IS DISPLAYED)');
      return;
    }

    // Create list of requests based on reccurence values.
    // Only create one request, if reccurenceText is set to be 'once', or when updating an event.
    const listEventReq: EventCredentials[] = [];
    const currentStartDate = new Date(eventStartDate);
    const currentEndDate = new Date(eventEndDate);

    if (recurrenceText === 'once' || !!eventId) {
      const eventReq: EventCredentials = {
        title,
        description,
        location: eventLocation,
        hostUser: username,
        eventStartDate,
        eventEndDate,
        capacity,
        community: eventCommunity,
        category,
        listKeywords,
        visibility,
      };

      listEventReq.push(eventReq);
    } else {
      while (currentStartDate.getTime() < new Date(recurringUntil).getTime() + 86400000) {
        const eventReq: EventCredentials = {
          title,
          description,
          location: eventLocation,
          hostUser: username,
          eventStartDate: format(currentStartDate, 'yyyy-MM-dd HH:mm'),
          eventEndDate: format(currentEndDate, 'yyyy-MM-dd HH:mm'),
          capacity,
          community: eventCommunity,
          category,
          listKeywords,
          visibility,
        };

        listEventReq.push(eventReq);
        currentStartDate.setDate(currentStartDate.getDate() + recurringDays);
        currentEndDate.setDate(currentEndDate.getDate() + recurringDays);
      }
    }

    // Submits API request to server. If succeeds, navigate to the appropriate page.
    try {
      if (!eventId) {
        const createdEvents = await Promise.all(listEventReq.map(req => createEvent(req)));
        setErr('');
        navigate(`/events/global/${createdEvents[0]._id}`);
      } else {
        await updateEvent(eventId, listEventReq[0]);
        setErr('');
        navigate(`/events/global/${eventId}`);
      }
    } catch (error) {
      setErr((error as Error).message);
    }
  };

  /**
   * Handles navigation when user clicked on 'cancel'.
   */
  const handleCancel = () => {
    if (!eventId) {
      navigate(`/communities/${communityId}`);
    } else {
      navigate(`/events/global/${eventId}`);
    }
  };

  return {
    eventId,
    title,
    description,
    location: eventLocation,
    eventStartDate,
    eventEndDate,
    capacity,
    category,
    keywords,
    loading,
    err,
    handleInputChange,
    handleSubmit,
    handleCancel,
    handleVisibilityChange,
    handleCategoryChange,
    visibility,
    handleRecurrenceChange,
    recurrenceText,
    recurringUntil,
  };
};

export default useEventSetting;
