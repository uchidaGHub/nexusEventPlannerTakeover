import React from 'react';
import './index.css';
import { SafeDatabaseUser } from '../../../../types/types';

interface UserCardViewProps {
  user: SafeDatabaseUser;
  handleUserCardViewClickHandler: (user: SafeDatabaseUser) => void;
  isSelected?: boolean; // ✅ NEW
}

const UserCardView = ({ user, isSelected, handleUserCardViewClickHandler }: UserCardViewProps) => (
  <div
    className={`user-card ${isSelected ? 'selected' : ''}`}
    onClick={() => handleUserCardViewClickHandler(user)}>
    <div className='user-card-header'>
      <h3 className='username'>{user.username}</h3>
      <span className='join-date'>joined {new Date(user.dateJoined).toLocaleDateString()}</span>
    </div>
    {/* Add any other user info you want to display */}
  </div>
);

export default UserCardView;
