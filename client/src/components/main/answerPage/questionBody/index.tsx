import React from 'react';
import './index.css';
import useUserContext from '../../../../hooks/useUserContext';
import { followQuestion } from '../../../../services/questionService';

/**
 * Interface representing the props for the QuestionBody component.
 *
 * - views - The number of views the question has received.
 * - text - The content of the question, which may contain hyperlinks.
 * - askby - The username of the user who asked the question.
 * - meta - Additional metadata related to the question, such as the date and time it was asked.
 * - questionId - The ID of the question.
 * - followers - Array of usernames who follow the question.
 */
interface QuestionBodyProps {
  views: number;
  text: string;
  askby: string;
  meta: string;
  questionId: string;
  followers: string[];
}

/**
 * QuestionBody component that displays the body of a question.
 * It includes the number of views, the question content (with hyperlink handling),
 * the username of the author, and additional metadata.
 *
 * @param views The number of views the question has received.
 * @param text The content of the question.
 * @param askby The username of the question's author.
 * @param meta Additional metadata related to the question.
 * @param questionId The ID of the question.
 * @param followers Array of usernames who follow the question.
 */
const QuestionBody = ({ views, text, askby, meta, questionId, followers }: QuestionBodyProps) => {
  const { user } = useUserContext();

  /**
   * Function to handle following or unfollowing a question.
   *
   * @param e - The click event.
   */
  const handleFollow = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) return;

    try {
      await followQuestion(questionId, user.username);
    } catch (error) {
      throw new Error('Error following/unfollowing question');
    }
  };

  // Check if the current user is following this question
  const isFollowing = user && followers && followers.includes(user.username);

  return (
    <div className='questionBody'>
      <div className='answer_question_view'>
        <span>{views} views</span>
        {user && (
          <button
            className={`follow-button ${isFollowing ? 'following' : ''}`}
            onClick={handleFollow}>
            {isFollowing ? 'Following' : 'Follow'}
          </button>
        )}
      </div>
      <div className='answer_question_right'>
        <span className='question_author'>{askby}</span>
        <span className='answer_question_meta'>asked {meta}</span>
      </div>
    </div>
  );
};

export default QuestionBody;
