import './index.css';
import AVAILABLE_CATEGORIES from '../../../../utils/categories';
import useEventSetting from '../../../../hooks/useEventSetting';

/**
 * Represents the EventUpdatePage component which displays the event update.
 * Provides functionality to update events.
 *
 * @param {EventUpdateProps} - Contains ID of an event to update, or none if creating a new event.
 */
const EventSettingPage = () => {
  const {
    eventId,
    title,
    description,
    location,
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
  } = useEventSetting();

  if (loading) {
    return (
      <div>
        <h1>Event Configure Page</h1>
        <h2>Loading event data...</h2>
      </div>
    );
  }

  return (
    <div className='container'>
      {!eventId && <h1>Creating new event</h1>}
      {eventId && <h1>Updating event</h1>}
      <form className='event-form' onSubmit={handleSubmit}>
        <h4>Event title</h4>
        <input
          className='event-input-text'
          type='text'
          value={title}
          onChange={e => handleInputChange(e, 'title')}
          placeholder='Enter event title'
          required
          id='title-input'
        />
        <h4>Event description</h4>
        <textarea
          id='description-input'
          className='event-input-text'
          rows={8}
          cols={60}
          value={description}
          onChange={e => handleInputChange(e, 'description')}
          placeholder='Enter description of an event'
          required
        />
        <h4>Event location</h4>
        <input
          type='text'
          className='event-input-text'
          value={location}
          onChange={e => handleInputChange(e, 'location')}
          placeholder='Enter location on an event'
          required
          id='location-input'
        />
        <div className='information-section'>
          <div className='short-informations'>
            <h4>Event starts</h4>
            <input
              type='datetime-local'
              className='event-input-text'
              value={eventStartDate}
              onChange={e => handleInputChange(e, 'eventStartDate')}
              required
              id='start-input'
            />
            <h4>Event ends</h4>
            <input
              type='datetime-local'
              className='event-input-text'
              value={eventEndDate}
              onChange={e => handleInputChange(e, 'eventEndDate')}
              required
              id='end-input'
            />
            <h4>Select Visibility</h4>
            <select
              name='selectedVisibility'
              className='visibility-selector'
              onInput={handleVisibilityChange}
              value={visibility}>
              <option value='public'>Visible and open to anyone</option>
              <option value='protected'>
                Visible to anyone, but open only to community members
              </option>
              <option value='private'>Visible and open only to community members</option>
            </select>
          </div>
          <div className='short-informations'>
            <h4>Capacity</h4>
            <input
              type='number'
              className='event-input-text'
              value={capacity}
              onChange={e => handleInputChange(e, 'capacity')}
              min='5'
              required
              id='end-input'
            />
            {!eventId && (
              <div>
                <h4>Recurrence</h4>
                <select
                  name='selectedRecurrence'
                  className='visibility-selector'
                  onInput={handleRecurrenceChange}
                  value={recurrenceText}>
                  <option value='once'>Once</option>
                  <option value='daily'>Every day</option>
                  <option value='weekly'>Every week</option>
                </select>
                {recurrenceText !== 'once' && (
                  <div>
                    <h4>Recurring Until</h4>
                    <input
                      type='date'
                      className='event-input-text'
                      value={recurringUntil}
                      onChange={e => handleInputChange(e, 'recurringUntil')}
                      required
                      id='recurring-to-input'
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        <h4>Category</h4>
        <select
          name='selectCategory'
          className='visibility-selector'
          onInput={handleCategoryChange}
          value={category}>
          {AVAILABLE_CATEGORIES.map(c => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <h4>Keywords (Seperate each by ;)</h4>
        <textarea
          className='event-input-text'
          id='keywords-input'
          rows={4}
          cols={40}
          value={keywords}
          onChange={e => handleInputChange(e, 'keywords')}
          placeholder='Enter keywords of an event'
        />
        {eventId && (
          <button type='submit' className='commit-button'>
            Update this event
          </button>
        )}
        {!eventId && (
          <button type='submit' className='commit-button'>
            Host this event
          </button>
        )}
      </form>
      {err && <p className='error-message'>{err}</p>}
      {!eventId && (
        <button className='commit-button' onClick={handleCancel}>
          Cancel and go back to community page.
        </button>
      )}
      {eventId && (
        <button className='commit-button' onClick={handleCancel}>
          Cancel and go back to event page.
        </button>
      )}
    </div>
  );
};

export default EventSettingPage;
