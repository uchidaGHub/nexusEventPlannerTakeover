/* eslint-disable @typescript-eslint/naming-convention */
import mongoose from 'mongoose';
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBell } from '@fortawesome/free-solid-svg-icons';
import { DatabaseNotification } from '@fake-stack-overflow/shared/types/notification';
import useHeader from '../../hooks/useHeader';
import useUserContext from '../../hooks/useUserContext';
import { NotificationUpdatePayload } from '../../types/types';
import { markNotificationAsRead, getNotifications } from '../../services/notificationService';
import './index.css';

const Header: React.FC = () => {
  const { handleSignOut } = useHeader();
  const { user, socket } = useUserContext();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState<NotificationUpdatePayload[]>([]);
  const [dropdownVisible, setDropdownVisible] = useState<boolean>(false);
  const [hasLoadedInitial, setHasLoadedInitial] = useState(false);

  // Load notifications from localStorage on mount
  useEffect(() => {
    if (!hasLoadedInitial) {
      const storedNotifications = localStorage.getItem('unreadNotifications');
      const shouldShowNotifications = localStorage.getItem('showNotifications') === 'true';

      if (storedNotifications) {
        const parsedNotifications = JSON.parse(storedNotifications);
        setNotifications(parsedNotifications);

        // Show notifications dropdown if flag is set
        if (shouldShowNotifications) {
          setDropdownVisible(true);
          // Clear the flag
          localStorage.removeItem('showNotifications');
        }
        setHasLoadedInitial(true);
      }
    }
  }, [hasLoadedInitial]);

  // Load unread notifications when user logs in or changes
  useEffect(() => {
    const loadUnreadNotifications = async () => {
      // Skip the initial load since we already have notifications from login
      if (!hasLoadedInitial) {
        return;
      }

      if (user?._id) {
        try {
          const userNotifications = await getNotifications(user.username);
          // Filter out error responses and unread notifications
          const unreadNotifications = userNotifications
            .filter(
              (
                notification,
              ): notification is DatabaseNotification & { _id: mongoose.Types.ObjectId } =>
                !('error' in notification) && !notification.read && '_id' in notification,
            )
            .map(notification => ({
              _id: notification._id.toString(),
              message: notification.message,
              user: notification.user,
              notificationType: notification.notificationType,
              link: notification.link,
              read: false,
            }));
          setNotifications(unreadNotifications);
          // Store in localStorage for persistence
          localStorage.setItem('unreadNotifications', JSON.stringify(unreadNotifications));
        } catch (error) {
          throw new Error('Error loading notifications');
        }
      }
    };

    loadUnreadNotifications();
  }, [user.username, hasLoadedInitial, user?._id]);

  useEffect(() => {
    const handleNotificationUpdate = (notification: NotificationUpdatePayload) => {
      if (notification.user === user?.username) {
        setNotifications(prev => [...prev, { ...notification, read: false }]);
        setDropdownVisible(true);
      }
    };

    socket?.on('notificationUpdate', handleNotificationUpdate);

    return () => {
      socket?.off('notificationUpdate', handleNotificationUpdate);
    };
  }, [socket, user?.username]);

  const handleNotificationClick = async (
    notification: NotificationUpdatePayload,
    index: number,
  ) => {
    try {
      // Mark notification as read in the backend
      await markNotificationAsRead(notification._id);

      // Remove from local state
      const updatedNotifications = notifications.filter((_, i) => i !== index);
      setNotifications(updatedNotifications);

      // Update localStorage
      localStorage.setItem('unreadNotifications', JSON.stringify(updatedNotifications));

      if (notifications.length === 1) {
        setDropdownVisible(false);
      }

      // Navigate if there's a link
      if (notification.link) {
        navigate(notification.link);
      }
    } catch (error) {
      throw new Error('Error marking notification as read');
    }
  };

  const handleBellClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDropdownVisible(!dropdownVisible);
  };

  const handleBackdropClick = () => {
    setDropdownVisible(false);
  };

  const handleViewProfile = () => {
    if (user) {
      navigate(`/user/${user.username}`);
    } else {
      navigate('/login');
    }
  };

  return (
    <header className='header'>
      <div className='header-left'>
        <Link to='/communities' className='logo-text'>
          Nexus
        </Link>
      </div>

      <div className='header-right'>
        <button className='view-profile-button' onClick={handleViewProfile}>
          View Profile
        </button>
        <button onClick={handleSignOut} className='logout-button'>
          Log out
        </button>
        <div className='notification-container'>
          <div className='bell-icon' onClick={handleBellClick}>
            <FontAwesomeIcon icon={faBell} />
            {notifications.length > 0 && (
              <span className='notification-count'>{notifications.length}</span>
            )}
          </div>
          {dropdownVisible && (
            <>
              <div className='backdrop' onClick={handleBackdropClick} />
              <div className='notification-dropdown'>
                {notifications.length === 0 ? (
                  <div className='no-notifications'>No new notifications</div>
                ) : (
                  notifications.map((notification, index) => (
                    <div
                      key={notification._id}
                      className='notification-item'
                      onClick={() => handleNotificationClick(notification, index)}>
                      {notification.message}
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
