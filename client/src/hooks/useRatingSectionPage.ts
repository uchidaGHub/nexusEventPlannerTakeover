import { ChangeEvent, useState } from 'react';
import useUserContext from './useUserContext';
import { addFeedback } from '../services/eventService';
import { EventFeedback } from '../types/types';

/**
 * Custom hook which manages users giving rating to completed events.
 *
 * @params eventId: ID of an event which this rating will correspond to.
 */
const useRatingSection = (eventId: string) => {
  const { username } = useUserContext().user;

  const [score, setScore] = useState<number>(5);
  const [userComment, setComment] = useState<string>('');

  const [err, setErr] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string>('');

  /**
   * Handles change in values entered in score input element.
   */
  const handleScoreChange = (e: ChangeEvent<HTMLInputElement>) => {
    const enteredScore = Number(e.target.value);

    if (enteredScore >= 1 && enteredScore <= 5) {
      setScore(enteredScore);
    }
  };

  /**
   * Handles change in text entered in the comment input element.
   */
  const handleCommentChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setComment(e.target.value);
    setStatusMessage('');
  };

  /**
   * Submit rating by adding new rating object on the event.
   */
  const submitFeedback = async () => {
    const feedback: EventFeedback = {
      username,
      rating: score,
      comment: userComment,
    };

    try {
      await addFeedback(eventId, feedback);
      setErr('');
      setComment('');
      setStatusMessage('Feedback Submitted!');
    } catch (error) {
      setErr((error as Error).message);
    }
  };

  return {
    submitFeedback,
    score,
    handleScoreChange,
    userComment,
    handleCommentChange,
    err,
    statusMessage,
  };
};

export default useRatingSection;
