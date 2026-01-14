import { getMetaData } from '../../../tool';
import { Comment } from '../../../types/types';
import './index.css';
import QuestionBody from './questionBody';
import CommentSection from '../commentSection';
import useAnswerPage from '../../../hooks/useAnswerPage';

/**
 * AnswerPage component that displays the full content of a question along with its answers.
 * It also includes the functionality to vote, ask a new question, and post a new answer.
 */
const AnswerPage = () => {
  const { questionID, question, handleNewComment, handleNewAnswer } = useAnswerPage();

  if (!question || !question.text) {
    return null;
  }

  return (
    <div className='answer-page-container'>
      <div className='question-content'>
        <h1 className='question-title'>{question.title}</h1>
        <p className='question-text'>{question.text}</p>

        <QuestionBody
          text={question.text || ''}
          views={question.views?.length || 0}
          askby={question.askedBy || ''}
          meta={getMetaData(new Date(question.askDateTime))}
          questionId={questionID}
          followers={question.followers || []}
        />

        <div className='comments-section'>
          <CommentSection
            comments={question.comments || []}
            handleAddComment={(comment: Comment) =>
              handleNewComment(comment, 'question', questionID)
            }
          />
        </div>
      </div>

      <div className='answers-section'>
        <h2 className='answers-header'>{question.answers.length} Answers</h2>
        {question.answers.map(a => (
          <div key={String(a._id)} className='answer-container'>
            <div className='answer-content'>
              <p className='answer-text'>{a.text}</p>
              <div className='answer-meta'>
                <span>answered by {a.ansBy}</span>
                <span>{getMetaData(new Date(a.ansDateTime))}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <button className='answer-button' onClick={handleNewAnswer}>
        Answer Question
      </button>
    </div>
  );
};

export default AnswerPage;
