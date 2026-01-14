import { ChangeEvent, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import useUserContext from './useUserContext';
import { DatabaseEvent } from '../types/types';
import { getUserByUsername } from '../services/userService';
import { getEvents, getEventById, getEventsByUser } from '../services/eventService';
import AVAILABLE_CATEGORIES from '../utils/categories';

/**
 * Custom hool that provides state and functions for events list page.
 * Includes a selected event, list of events, and events search functionality.
 */
const useEventsListPage = () => {
  const { username } = useUserContext().user;
  const { listTitleUrl } = useParams<{ listTitleUrl: 'global' | 'recommended' | 'user' }>();
  const { eventId } = useParams<{ eventId: string | undefined }>();

  const [selectedEvent, setSelectedEvent] = useState<DatabaseEvent | null>(null);
  const [events, setEvents] = useState<DatabaseEvent[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [searchFilter, setSearchFilter] = useState<string[]>([]);
  const [listTitle, setListTitle] = useState<string>('');
  const [listCategories, setListCategories] = useState<string[]>(AVAILABLE_CATEGORIES);

  const [showCompletedEventsOption, setShowCompletedEventsOption] = useState<boolean>(false);
  const [showCompletedEvents, setShowCompletedEvents] = useState<boolean>(false);

  useEffect(() => {
    /**
     * Function to fetch events based on current events list on the database.
     */
    const fetchEvents = async () => {
      if (listTitleUrl === 'global') {
        const listEvents = await getEvents();
        setEvents(listEvents);
      } else if (listTitleUrl === 'recommended') {
        const listEvents = await getEvents();
        const user = await getUserByUsername(username);
        setEvents(listEvents);
        if (!user.interests || user.interests.length === 0) {
          setListCategories(AVAILABLE_CATEGORIES);
        } else {
          setListCategories(user.interests ? user.interests : AVAILABLE_CATEGORIES);
        }
      } else if (listTitleUrl === 'user') {
        const listEvents = await getEventsByUser(username, showCompletedEvents);
        setEvents(listEvents);
      }
    };

    fetchEvents();
  }, [selectedEvent?.listRSVPUsers.length, listTitleUrl, showCompletedEvents, username]);

  useEffect(() => {
    /**
     * Function to set selected event to default event provided by URL param.
     * @returns do nothing if params is not provided.
     */
    const setDefaultEvent = async () => {
      if (!eventId) return;

      const event = await getEventById(eventId);
      setSelectedEvent(event);
    };

    setDefaultEvent();
  }, [eventId]);

  useEffect(() => {
    /**
     * Function to change list title, and show or hide appropriate option components
     * as user navigates to different kinds of events list.
     */
    const setListTitleFromUrl = () => {
      switch (listTitleUrl) {
        case 'global':
          setListTitle('Global Events');
          setListCategories(AVAILABLE_CATEGORIES);
          setShowCompletedEventsOption(false);
          setShowCompletedEvents(false);
          break;
        case 'recommended':
          setListTitle('Recommended Events');
          setShowCompletedEventsOption(false);
          setShowCompletedEvents(false);
          break;
        case 'user':
          setListTitle('Your Events');
          setListCategories(AVAILABLE_CATEGORIES);
          setShowCompletedEventsOption(true);
          break;
        default:
          setListTitle('BUG IF THIS IS DISPLAYED');
          setListCategories(AVAILABLE_CATEGORIES);
          setShowCompletedEventsOption(false);
          setShowCompletedEvents(false);
      }
    };

    setListTitleFromUrl();
  }, [listTitleUrl]);

  /**
   * Handles event selectionn made by the user. Displays Event Homepage of given event ID.
   * @param id ID of an event to display.
   */
  const handleEventSelect = async (id: string) => {
    const event = await getEventById(id);
    setSelectedEvent(event);
  };

  /**
   * Function to handle change in selected category.
   */
  const handleCategoryChange = (e: ChangeEvent<HTMLSelectElement>) => {
    setSelectedCategory(e.target.value);
  };

  /**
   * Function to handle change elements in the search input field.
   * @param e - the event object.
   */
  const handleSearchInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    const listWordsSearched = e.target.value.split(' ').map(w => w.toLowerCase());
    setSearchFilter(listWordsSearched);
  };

  /**
   * Function to check if given event object contains any words entered in the
   * search term is contained as its keyword, and event has same category as currently selected category.
   *
   * @returns true, if any one of keyword entered as search term is contained
   * in the event's keyword list. false, if not. Always returns true if the
   * search term is empty.
   */
  const filterBySearch = (event: DatabaseEvent) => {
    if (searchTerm === '') return true;

    return event.listKeywords.some(keyword =>
      searchFilter.some(word => word === keyword.toLowerCase()),
    );
  };

  /**
   * Checks if category of given event is contained in current user's interests.
   * If user does not specify interests, or if currently not displaying "recommended" events,
   * always return true.
   * @param event Event object to check above condition.
   */
  const filterByUserInterests = (event: DatabaseEvent) => {
    if (listTitleUrl !== 'recommended') {
      return true;
    }

    return listCategories.some(category => event.category === category);
  };

  /**
   * Handle users click on the checkbox of show completed events option.
   */
  const toggleShowCompletedEvents = () => {
    setShowCompletedEvents(!showCompletedEvents);
  };

  const listEventsFilteredByInterests = events.filter(event => filterByUserInterests(event));
  const listEventsFilteredBySearch = listEventsFilteredByInterests.filter(event =>
    filterBySearch(event),
  );
  const filteredEventsList = listEventsFilteredBySearch.filter(
    event => selectedCategory === 'all' || event.category === selectedCategory,
  );

  return {
    username,
    events: filteredEventsList,
    selectedEvent,
    handleEventSelect,
    selectedCategory,
    handleCategoryChange,
    searchTerm,
    handleSearchInputChange,
    listTitle,
    listCategories,
    showCompletedEventsOption,
    showCompletedEvents,
    toggleShowCompletedEvents,
  };
};

export default useEventsListPage;
