import './index.css';
import useRatingSectionPage from '../../../../../hooks/useRatingSectionPage';

/**
 * Interface representing the props for the rating section components.
 *
 * eventId - The ID of an event details which this page will correspond to.
 */
interface RatingSectionProps {
  eventId: string;
}

/**
 * Represents rating section component where user can leave rating or comment on
 * individual completed events.
 */
const RatingSection = ({ eventId }: RatingSectionProps) => {
  const {
    submitFeedback,
    score,
    handleScoreChange,
    userComment,
    handleCommentChange,
    err,
    statusMessage,
  } = useRatingSectionPage(eventId);

  return (
    <div className='rating-section'>
      {err !== '' && <h1>{err}</h1>}
      <h2>Leave rating and comments for completed event</h2>
      <div className='input-section'>
        <div className='score-section'>
          <h4>Score out of 5</h4>
          <input
            type='number'
            className='event-input-text'
            value={score}
            onChange={e => handleScoreChange(e)}
            min='1'
            max='5'
            required
            id='score-input'
          />
        </div>
        <div className='event-comment-section'>
          <h4>Comment</h4>
          <textarea
            id='comment-input'
            className='event-input-text'
            rows={8}
            cols={60}
            value={userComment}
            onChange={e => handleCommentChange(e)}
            placeholder='Enter comment'
          />
        </div>
      </div>
      <button className='commit-button' onClick={submitFeedback}>
        Submit Rating
      </button>
      <h2 className='event-status-message'>{statusMessage}</h2>
    </div>
  );
};

export default RatingSection;
