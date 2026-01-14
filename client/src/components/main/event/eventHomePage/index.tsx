import './index.css';
import useEventHomePage from '../../../../hooks/useEventHomePage';
import RatingSection from './ratingSection';
import RatingViewer from './ratingViewer';
import NotificationSender from './notificationSender';

/**
 * Interface representing the props for the event homepage component.
 *
 * eventId - The ID of an event details which this homepage will correspond to.
 */
interface EventHomepageProps {
  eventId: string;
}

/**
 * Represents the EventHomePage component which displays specific details of each event.
 * Also provides functionality to RSVP to event, cancel RSVP, or edit event details.
 */
const EventHomePage = ({ eventId }: EventHomepageProps) => {
  const {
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
  } = useEventHomePage(eventId);

  const userIsHost = buttonText === 'Edit This Event';

  if (loading) {
    return (
      <div>
        <h2>Loading event data...</h2>
      </div>
    );
  }

  if (err) {
    return (
      <div>
        <h2>ERROR: {err}</h2>
      </div>
    );
  }

  return (
    <div className='event-homepage'>
      <div className='information-container-with-border-default'>
        <div className='event-homepage-header'>
          <h1>{title}</h1>
        </div>
        <div className='information-container'>
          <div className='clickable' onClick={() => handleCommunityClick(communityId)}>
            <p className='label'>Community</p>
            <p className='content'>{communityName}</p>
          </div>
          <div className='clickable' onClick={() => handleUserClick(hostUser)}>
            <p className='label'>Hosted by</p>
            <p className='content'>{hostUser}</p>
          </div>
        </div>
        <div className='information-container'>
          <p className='label'>Location</p>
          <p className='content'>{location},</p>
          {numAvaliableSpots > 0 && (
            <p className='label'>
              {numAvaliableSpots} / {numAvaliableSpots + numRSVPUsers} more spots avaliable
            </p>
          )}
          {numAvaliableSpots === 0 && <p className='event-full-text'>No more spots avaliable</p>}
        </div>
        <div className='information-container'>
          {(eventStatus === 'upcoming' && <p className='event-upcoming'>Upcoming</p>) ||
            (eventStatus === 'ongoing' && <p className='event-ongoing'>Ongoing</p>) ||
            (eventStatus === 'finished' && <p className='event-finished'>Finished</p>) ||
            (eventStatus === 'canceled' && <p className='event-finished'>Canceled</p>)}
          {isMultipleDays && (
            <div className='information-container'>
              <p className='content'>
                {eventStartDate} to {eventEndDate}
              </p>
            </div>
          )}
          {!isMultipleDays && (
            <div className='information-container'>
              <p className='content'>
                {eventDate} {startTime} to {endTime}
              </p>
            </div>
          )}
        </div>
      </div>
      <div className='information-container-with-border'>
        <div className='information-container-left'>
          <div>
            <div className='tag-label'>Category:</div>
            <div className='tag-container'>
              <div className='tag'>{category}</div>
            </div>
          </div>
          <div>
            <div className='tag-label'>Keywords:</div>
            <div className='tag-container'>
              {keywords.map((keyword, index) => (
                <span key={index} className='tag'>
                  {keyword}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className='information-container-with-border'>
        <h3>Description:</h3>
        <p>{description}</p>
        <p>Created date: {hostedDate}</p>
      </div>
      {(displayButton && (
        <button className='event-interaction-button' onClick={handleEventInteraction}>
          {buttonText}
        </button>
      )) || <h2 className='cannot-rsvp-message'>{buttonDisableReason}</h2>}
      <div>
        {showRSVPUsers &&
          listRSVPUsers.map(user => (
            <h3 key={user} className='user-display' onClick={() => handleUserClick(user)}>
              {user}
            </h3>
          ))}
      </div>
      {userIsHost && (
        <button className='event-interaction-button' onClick={toggleShowRSVPUsers}>
          {showRSVPUsers ? 'Hide users attending this event' : 'Show users attending this event'}
        </button>
      )}
      {showNotificationSender && (
        <NotificationSender
          eventId={eventId}
          eventName={title}
          listUsers={listRSVPUsers.filter(u => u !== hostUser)}
        />
      )}
      {userIsHost && (
        <button className='event-interaction-button' onClick={toggleShowNotificationSender}>
          {showNotificationSender
            ? 'Hide notification sender'
            : 'Send notifications to all participants'}
        </button>
      )}
      {displayRatingSection && <RatingSection eventId={eventId} />}
      {displayRatingViewer && <RatingViewer feedbacks={feedbacks} />}
      <div className='status-message'>
        <h3>{rsvpStatus}</h3>
      </div>
      {userIsHost && eventStatus === 'upcoming' && (
        <button className='danger-button' onClick={handleCancelEvent}>
          Cancel This Event
        </button>
      )}
    </div>
  );
};

export default EventHomePage;
