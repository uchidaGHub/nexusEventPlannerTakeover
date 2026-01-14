import React, { useState, useContext, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './layout/index';
import Login from './auth/login';
import { FakeSOSocket, SafeDatabaseUser } from '../types/types';
import LoginContext from '../contexts/LoginContext';
import UserContext from '../contexts/UserContext';

import TagPage from './main/tagPage';
import NewQuestionPage from './main/newQuestion';
import NewAnswerPage from './main/newAnswer';
import AnswerPage from './main/answerPage';
import MessagingPage from './main/messagingPage';
import DirectMessage from './main/directMessage';
import Signup from './auth/signup';
import UsersListPage from './main/usersListPage';
import ProfileSettings from './profileSettings';
import AllGamesPage from './main/games/allGamesPage';
import GamePage from './main/games/gamePage';
import CommunitiesPage from './community/CommunitiesPage';
import EventsListPage from './main/event/eventListsPage';
import EventSettingPage from './main/event/eventSettingPage';
import CommunityPage from './main/communityPage';
import QuestionPage from './main/questionPage';

const ProtectedRoute = ({
  user,
  socket,
  children,
}: {
  user: SafeDatabaseUser | null;
  socket: FakeSOSocket | null;
  children: JSX.Element;
}) => {
  if (!user || !socket) {
    return <Navigate to='/' />;
  }

  return <UserContext.Provider value={{ user, socket }}>{children}</UserContext.Provider>;
};

interface EventPlannerProps {
  socket: FakeSOSocket | null;
  children?: React.ReactNode;
}

/**
 * Represents the main component of the application.
 * It manages user authentication and routing.
 */
const EventPlanner: React.FC<EventPlannerProps> = ({ socket, children }) => {
  const userContextData = useContext(UserContext);
  const user = userContextData?.user || null;
  const [userState, setUserState] = useState<SafeDatabaseUser | null>(null);

  // Join user's room when user state changes
  useEffect(() => {
    if (userState && socket) {
      socket.emit('joinUserRoom', userState.username);
    }
  }, [userState, socket]);

  // Add console log to debug
  // Keep this redirect - it was working before
  if (user && window.location.pathname === '/') {
    return <Navigate to='/communities' replace />;
  }

  // If user is logged in, redirect to communities
  if (user && window.location.pathname === '/') {
    return <Navigate to='/communities' replace />;
  }

  return (
    <LoginContext.Provider value={{ setUser: setUserState }}>
      <Routes>
        {/* Test route - remove later */}
        <Route
          path='/test'
          element={<div style={{ padding: '20px', color: 'black' }}>Test Route</div>}
        />

        {/* Protected Routes - Communities First */}
        <Route
          element={
            <ProtectedRoute user={userState} socket={socket}>
              <Layout />
            </ProtectedRoute>
          }>
          {/* Communities Routes */}
          <Route path='/communities' element={<CommunitiesPage />} />
          <Route path='/communities/:id' element={<CommunityPage />} />

          {/* Other Protected Routes */}
          <Route path='/home' element={<QuestionPage />} />
          <Route path='/tags' element={<TagPage />} />
          <Route path='/messaging' element={<MessagingPage />} />
          <Route path='/messaging/direct-message' element={<DirectMessage />} />
          <Route path='/question/:qid' element={<AnswerPage />} />
          <Route path='/new/question' element={<NewQuestionPage />} />
          <Route path='/new/answer/:qid' element={<NewAnswerPage />} />
          <Route path='/users' element={<UsersListPage />} />
          <Route path='/user/:username' element={<ProfileSettings />} />
          <Route path='/profile/:username' element={<ProfileSettings />} />
          <Route path='/games' element={<AllGamesPage />} />
          <Route path='/games/:gameID' element={<GamePage />} />

          {/* Events Routes */}
          <Route path='/events/:listTitleUrl' element={<EventsListPage />} />
          <Route path='/events/:listTitleUrl/:eventId' element={<EventsListPage />} />
          <Route path='/events/create' element={<EventSettingPage />} />
          <Route path='/events/edit/:eventId' element={<EventSettingPage />} />
        </Route>

        {/* Public Routes */}
        <Route path='/' element={<Login />} />
        <Route path='/signup' element={<Signup />} />

        {/* Catch-all redirect to communities */}
        <Route path='*' element={<Navigate to='/communities' replace />} />
      </Routes>
      {children}
    </LoginContext.Provider>
  );
};

export default EventPlanner;
