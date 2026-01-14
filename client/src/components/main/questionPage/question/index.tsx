import React from 'react';
import { ObjectId } from 'mongodb';
import { useNavigate } from 'react-router-dom';
import './index.css';
import { getMetaData } from '../../../../tool';
import { PopulatedDatabaseQuestion } from '../../../../types/types';
import useUserContext from '../../../../hooks/useUserContext';
import { followQuestion } from '../../../../services/questionService';

/**
 * Interface representing the props for the Question component.
 *
 * q - The question object containing details about the question.
 */
interface QuestionProps {
  question: PopulatedDatabaseQuestion;
}

/**
 * Question component renders the details of a question including its title, tags, author, answers, and views.
 * Clicking on the component triggers the handleAnswer function,
 * and clicking on a tag triggers the clickTag function.
 *
 * @param q - The question object containing question details.
 */
const QuestionView = ({ question }: QuestionProps) => {
  const navigate = useNavigate();
  const { user } = useUserContext();

  /**
   * Function to navigate to the home page with the specified tag as a search parameter.
   *
   * @param tagName - The name of the tag to be added to the search parameters.
   */
  const clickTag = (tagName: string) => {
    const searchParams = new URLSearchParams();
    searchParams.set('tag', tagName);

    navigate(`/home?${searchParams.toString()}`);
  };

  /**
   * Function to navigate to the specified question page based on the question ID.
   *
   * @param questionID - The ID of the question to navigate to.
   */
  const handleAnswer = (questionID: ObjectId) => {
    navigate(`/question/${questionID}`);
  };

  /**
   * Function to handle following or unfollowing a question.
   *
   * @param e - The click event.
   * @param questionID - The ID of the question to follow/unfollow.
   */
  const handleFollow = async (e: React.MouseEvent, questionID: ObjectId) => {
    e.stopPropagation();
    if (!user) return;

    try {
      const updatedQuestion = await followQuestion(questionID.toString(), user.username);
      // Update the local state with the new followers list
      if (updatedQuestion.followers) {
        question.followers = updatedQuestion.followers;
      }
    } catch (error) {
      throw new Error('Error following/unfollowing question');
    }
  };

  // Check if the current user is following this question
  const isFollowing = user && question.followers && question.followers.includes(user.username);

  return (
    <div
      className='question right_padding'
      onClick={() => {
        if (question._id) {
          handleAnswer(question._id);
        }
      }}>
      <div className='postStats'>
        <div>{question.answers.length || 0} answers</div>
        <div>{question.views.length} views</div>
        {user && (
          <button
            className={`follow-button ${isFollowing ? 'following' : ''}`}
            onClick={e => question._id && handleFollow(e, question._id)}>
            {isFollowing ? 'Following' : 'Follow'}
          </button>
        )}
      </div>
      <div className='question_mid'>
        <div className='postTitle'>{question.title}</div>
        <div className='question_tags'>
          {question.tags.map(tag => (
            <button
              key={String(tag._id)}
              className='question_tag_button'
              onClick={e => {
                e.stopPropagation();
                clickTag(tag.name);
              }}>
              {tag.name}
            </button>
          ))}
        </div>
      </div>
      <div className='lastActivity'>
        <div className='question_author'>{question.askedBy}</div>
        <div>&nbsp;</div>
        <div className='question_meta'>asked {getMetaData(new Date(question.askDateTime))}</div>
      </div>
    </div>
  );
};

export default QuestionView;
