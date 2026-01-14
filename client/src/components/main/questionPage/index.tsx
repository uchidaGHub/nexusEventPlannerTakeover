import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../shared/formStyles.css';
import './index.css';
import { faThumbsUp, faThumbsDown } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import QuestionHeader from './header';
import useQuestionPage from '../../../hooks/useQuestionPage';
import useUserContext from '../../../hooks/useUserContext';
import { upvoteQuestion, downvoteQuestion } from '../../../services/questionService';

/**
 * QuestionPage component renders a page displaying a list of questions
 * based on filters such as order and search terms.
 */
const QuestionPage = () => {
  const { titleText, qlist, setQuestionOrder } = useQuestionPage();
  const { user } = useUserContext();
  const [votes, setVotes] = useState<Record<string, number>>({});
  const [userVotes, setUserVotes] = useState<Record<string, 'upvote' | 'downvote' | null>>({});
  let voteChange = 0;
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    // Initialize votes state from qlist
    const initialVotes = qlist.reduce(
      (acc, q) => ({
        ...acc,
        [q._id.toString()]: q.upVotes.length - q.downVotes.length,
      }),
      {},
    );

    // Initialize user's vote status
    const initialUserVotes = qlist.reduce((acc, q) => {
      let voteType = null;
      if (q.upVotes.includes(user.username)) {
        voteType = 'upvote';
      } else if (q.downVotes.includes(user.username)) {
        voteType = 'downvote';
      }
      return { ...acc, [q._id.toString()]: voteType };
    }, {});

    setVotes(initialVotes);
    setUserVotes(initialUserVotes);
  }, [qlist, user.username]);

  const handleVote = async (qid: string, type: 'upvote' | 'downvote', username: string) => {
    const currentVote = userVotes[qid];

    try {
      // If clicking the same button, remove the vote
      if (currentVote === type) {
        voteChange = type === 'upvote' ? -1 : 1;
        setUserVotes(prev => ({ ...prev, [qid]: null }));
      }
      // If changing vote from opposite to this type
      else if (currentVote !== null) {
        voteChange = type === 'upvote' ? 2 : -2;
        setUserVotes(prev => ({ ...prev, [qid]: type }));
      }
      // If new vote
      else {
        voteChange = type === 'upvote' ? 1 : -1;
        setUserVotes(prev => ({ ...prev, [qid]: type }));
      }

      // Update UI optimistically
      setVotes(prev => ({
        ...prev,
        [qid]: prev[qid] + voteChange,
      }));

      // Make API call
      if (type === 'upvote') {
        await upvoteQuestion(qid, username);
      } else {
        await downvoteQuestion(qid, username);
      }
    } catch (error) {
      // Now voteChange is accessible here
      setVotes(prev => ({
        ...prev,
        [qid]: prev[qid] - voteChange,
      }));
      setUserVotes(prev => ({
        ...prev,
        [qid]: currentVote,
      }));
    }
  };

  const handleQuestionClick = (qid: string) => {
    navigate(`/question/${qid}`);
  };

  const handleSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      const searchParams = new URLSearchParams();

      // Remove any existing [tag] syntax to allow direct tag searching
      const cleanQuery = searchQuery.replace(/\[|\]/g, '');

      // Set both search and tag parameters to allow backend to search both
      searchParams.set('search', cleanQuery);
      searchParams.set('tag', cleanQuery);

      navigate(`/home?${searchParams.toString()}`);
    }
  };

  return (
    <div className='question-page-container'>
      <div className='search-container'>
        <input
          type='text'
          className='search-bar'
          placeholder='Search questions or tags...'
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          onKeyDown={handleSearch}
        />
      </div>

      <QuestionHeader
        titleText={titleText}
        qcnt={qlist.length}
        setQuestionOrder={setQuestionOrder}
      />

      <div className='question-list'>
        {qlist.map(q => (
          <div key={String(q._id)} className='question-card'>
            <div
              className='question-content'
              onClick={() => handleQuestionClick(q._id.toString())}
              style={{ cursor: 'pointer' }}>
              <div className='question-main'>
                <h2 className='question-title'>{q.title}</h2>
                <p className='question-text'>{q.text}</p>

                <div className='question-tags'>
                  {q.tags.map(tag => (
                    <button key={tag._id.toString()} className='tag-button'>
                      {tag.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className='question-metadata'>
                <div className='metadata-stats'>
                  <span className='view-count'>
                    <i className='far fa-eye'></i> {q.views.length} views
                  </span>
                  <span className='answer-count'>
                    <i className='far fa-comment-alt'></i> {q.answers.length} answers
                  </span>
                </div>
                <div className='metadata-user'>
                  <span className='asked-by'>Asked by {q.askedBy}</span>
                  <span className='ask-date'>{new Date(q.askDateTime).toLocaleDateString()}</span>
                </div>
              </div>
            </div>

            <div className='vote-section' onClick={e => e.stopPropagation()}>
              <button
                className={`vote-button ${userVotes[q._id.toString()] === 'upvote' ? 'voted' : ''}`}
                onClick={e => {
                  e.stopPropagation();
                  handleVote(q._id.toString(), 'upvote', user.username);
                }}
                aria-label='Upvote'>
                <FontAwesomeIcon icon={faThumbsUp} />
              </button>
              <span className='vote-count'>{votes[q._id.toString()] || 0}</span>
              <button
                className={`vote-button ${userVotes[q._id.toString()] === 'downvote' ? 'voted' : ''}`}
                onClick={e => {
                  e.stopPropagation();
                  handleVote(q._id.toString(), 'downvote', user.username);
                }}
                aria-label='Downvote'>
                <FontAwesomeIcon icon={faThumbsDown} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {titleText === 'Search Results' && !qlist.length && (
        <div className='no-results'>No Questions Found</div>
      )}
    </div>
  );
};

export default QuestionPage;
