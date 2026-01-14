import React, { useContext } from 'react';
import './index.css';
import { useNavigate } from 'react-router-dom';
import UserCardView from './userCard';
import UsersListHeader from './header';
import useUsersListPage from '../../../hooks/useUsersListPage';
import { SafeDatabaseUser } from '../../../types/types';
import UserContext from '../../../contexts/UserContext';

/**
 * Interface representing the props for the UsersListPage component.
 * - handleUserSelect: function to call when a user is selected
 * - selectedUsernames: array of usernames already selected (for group chat)
 */
interface UserListPageProps {
  handleUserSelect?: (user: SafeDatabaseUser) => void;
  selectedUsernames?: string[]; // ✅ Added for multi-user selection
}

/**
 * UsersListPage component renders a page displaying a list of users
 * based on search content filtering. Includes a search bar and user cards.
 */
const UsersListPage = (props: UserListPageProps) => {
  const { userList, setUserFilter } = useUsersListPage();
  const { handleUserSelect = null, selectedUsernames = [] } = props;
  const navigate = useNavigate();
  const userContextValue = useContext(UserContext);
  const currentUser = userContextValue?.user;

  /**
   * Handles the click event on a user card.
   * If handleUserSelect is provided, it adds the user to selection.
   * Otherwise, navigates to the user's profile.
   */
  const handleUserCardViewClickHandler = (user: SafeDatabaseUser): void => {
    if (handleUserSelect) {
      handleUserSelect(user);
    } else if (user.username) {
      navigate(`/profile/${user.username}`);
    }
  };

  // Sort the user list to put the current user at the top
  const sortedUserList = [...userList].sort((a, b) => {
    // If a is the current user, it should come first
    if (currentUser && a._id === currentUser._id) return -1;
    // If b is the current user, it should come first
    if (currentUser && b._id === currentUser._id) return 1;
    // Otherwise, maintain the original order
    return 0;
  });

  return (
    <div className='user-card-container'>
      <UsersListHeader userCount={userList.length} setUserFilter={setUserFilter} />

      <div id='users_list' className='users_list'>
        {sortedUserList.map(user => (
          <UserCardView
            user={user}
            key={user.username}
            isSelected={selectedUsernames.includes(user.username)} // ✅ Highlight selected users
            handleUserCardViewClickHandler={handleUserCardViewClickHandler}
          />
        ))}
      </div>

      {userList.length === 0 && <div className='bold_title right_padding'>No Users Found</div>}
    </div>
  );
};

export default UsersListPage;
