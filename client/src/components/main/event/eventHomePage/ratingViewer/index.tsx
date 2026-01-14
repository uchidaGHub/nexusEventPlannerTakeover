import './index.css';
import { EventFeedback } from '../../../../../types/types';

/**
 * Interface representing the props for the rating viewer components.
 *
 * eventId - The ID of an event details which this page will correspond to.
 */
interface RatingViewerProps {
  feedbacks: EventFeedback[];
}

/**
 * Represents the component which displays ratings given to the event by other users.
 */
const RatingViewer = ({ feedbacks }: RatingViewerProps) => {
  let averageRating = 0;

  if (feedbacks.length !== 0) {
    averageRating = feedbacks.reduce((sum, f) => sum + f.rating, 0) / feedbacks.length;
  }

  return (
    <div className='rating-viewer'>
      <div className='score-viewer'>
        <h2>Average rating</h2>
        <h1>{averageRating.toFixed(2)}</h1>
      </div>
      <div className='comment-viewer'>
        {feedbacks.map(f => (
          <div key={f.username} className='rating-card'>
            <div className='comment-header'>
              <h3 className='comment-user'>{f.username}</h3>
              <div className='comment-score'>Score: {f.rating}</div>
            </div>
            <p>{f.comment}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RatingViewer;
