import './index.css';
import { DatabaseEvent } from '../../../../../types/types';

/**
 * EventsListCard component displays information about each event in the event search page.
 * Shows only basic information of the event. Also handles click to navigate to the event
 * home page of this event.
 */
const EventsListCard = ({
  user,
  event,
  handleEventSelect,
}: {
  user: string;
  event: DatabaseEvent;
  handleEventSelect: (eventId: string | undefined) => void;
}) => (
  <div onClick={() => handleEventSelect(event._id.toString())} className='event-list-card'>
    <h2>{event.title}</h2>
    <p>Location: {event.location}</p>
    <p>Open sopts: {event.capacity - event.listRSVPUsers.length}</p>
    {user === event.hostUser && <p className='event-status-hosted'>Hosted By You</p>}
    {event.canceled && <p className='event-status-completed'>Canceled</p>}
    {new Date(event.eventStartDate) > new Date() &&
      !event.canceled &&
      user !== event.hostUser &&
      !!event.listRSVPUsers.find(u => u === user) && (
        <p className='event-status-attending'>Attending this Event</p>
      )}
    {new Date(event.eventStartDate) <= new Date() &&
      new Date(event.eventEndDate) >= new Date() &&
      !event.canceled && <p className='event-status-completed'>Ongoing</p>}
    {new Date(event.eventEndDate) < new Date() && !event.canceled && (
      <p className='event-status-completed'>Finished</p>
    )}
  </div>
);

export default EventsListCard;
