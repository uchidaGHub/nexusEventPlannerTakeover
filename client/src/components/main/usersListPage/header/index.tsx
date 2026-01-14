import React from 'react';
import './index.css';

/**
 * Interface representing the props for the UserHeader component.
 *
 * userCount - The number of users to be displayed in the header.
 * setUserFilter - A function that sets the search bar filter value.
 */
interface UserHeaderProps {
  userCount: number;
  setUserFilter: (search: string) => void;
}

/**
 * UsersListHeader component displays the header section for a list of users.
 * It includes the title and search bar to filter the user.
 * Username search is case-sensitive.
 *
 * @param userCount - The number of users displayed in the header.
 * @param setUserFilter - Function that sets the search bar filter value.
 */
const UsersListHeader = ({ userCount, setUserFilter }: UserHeaderProps) => (
  <div className='header-container'>
    <div className='header-content'>
      <h1>Users List</h1>
      <input
        type='text'
        className='user-search-input'
        placeholder='Search Usernames ...'
        onChange={e => setUserFilter(e.target.value)}
      />
      <div className='user-count'>{userCount} users</div>
    </div>
  </div>
);

export default UsersListHeader;
