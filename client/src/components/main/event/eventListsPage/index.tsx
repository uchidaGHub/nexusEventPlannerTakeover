import './index.css';
import EventsListCard from './eventsListCard';
import EventHomePage from '../eventHomePage';
import useEventsListPage from '../../../../hooks/useEventsListPage';

/**
 * Represents the EventListPage component which displays all events that are currently
 * in the database, and users can look throw each of the by clicking on each events.
 * Also, users can filter which events to be displayed by search features.
 */
const EventsListPage = () => {
  const {
    username,
    events,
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
  } = useEventsListPage();

  return (
    <div className='event-page-container'>
      <div className='events-list-container'>
        <div className='event-list-header'>
          <h2>{listTitle}</h2>
          <input
            id='event-search-bar'
            className='search-input-list'
            placeholder='Search for events by keyword'
            type='text'
            value={searchTerm}
            onChange={handleSearchInputChange}
          />
          <select
            name='selectedCategory'
            className='search-input-list'
            onInput={handleCategoryChange}
            value={selectedCategory || 'all'}>
            <option value='all'>
              {(listTitle === 'Recommended Events' && 'All categories of your interest') ||
                'All categories'}
            </option>
            {listCategories.map(c => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          {showCompletedEventsOption && (
            <div className='show-completed-events'>
              <input
                type='checkbox'
                id='showCompEventsToggle'
                checked={showCompletedEvents}
                onChange={toggleShowCompletedEvents}
              />
              <label htmlFor='showCompEventsToggle'>Show completed events</label>
            </div>
          )}
        </div>
        <div className='events-list'>
          {events.map(event => (
            <EventsListCard
              key={String(event._id)}
              user={username}
              event={event}
              handleEventSelect={() => handleEventSelect(event._id.toString())}
            />
          ))}
        </div>
      </div>
      <div className='event-container'>
        {selectedEvent ? (
          <EventHomePage eventId={selectedEvent._id.toString()} />
        ) : (
          <h2>Select an event to view</h2>
        )}
      </div>
    </div>
  );
};

export default EventsListPage;
