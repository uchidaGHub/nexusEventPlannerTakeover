import React, { useEffect, useState, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import UserContext from '../../../contexts/UserContext';
import { getEvents } from '../../../services/eventService';
import { DatabaseEvent } from '../../../types/types';
import './index.css';

interface Community {
  _id: string;
  title: string;
  description: string;
  categories: string[];
  creator: {
    _id: string;
    username: string;
  };
  members: Array<{
    user: {
      _id: string;
      username: string;
    };
    role: string;
    joinedAt: Date;
  }>;
}

const CommunityPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const userContextValue = useContext(UserContext);
  const [community, setCommunity] = useState<Community | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [upcomingEvents, setUpcomingEvents] = useState<DatabaseEvent[]>([]);
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isMember, setIsMember] = useState(false);

  useEffect(() => {
    const fetchCommunity = async () => {
      try {
        const response = await fetch(`${process.env.REACT_APP_SERVER_URL}/api/communities/${id}`, {
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          if (response.status === 404) {
            throw new Error('Community not found');
          }
          throw new Error('Failed to fetch community');
        }

        const data = await response.json();
        setCommunity(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchCommunity();
    }
  }, [id]);

  useEffect(() => {
    const fetchUpcomingEvents = async () => {
      try {
        const events = await getEvents(id);
        setUpcomingEvents(events);
      } catch (err) {
        throw new Error('Error fetching upcoming events');
      }
    };

    if (id) {
      fetchUpcomingEvents();
    }
  }, [id]);

  useEffect(() => {
    if (community && userContextValue?.user) {
      // Check if user is the creator
      const isCreator = community.creator._id.toString() === userContextValue.user._id.toString();

      // Check if user is an admin
      const userMember = community.members.find(
        member => member.user._id.toString() === userContextValue.user._id.toString(),
      );

      const hasAdminRole = userMember?.role === 'admin';

      // Set admin status - either creator or has admin role
      setIsAdmin(isCreator || hasAdminRole);

      // Set member status
      setIsMember(!!userMember);
    }
  }, [community, userContextValue]);

  const handleCreateEvent = () => {
    navigate('/events/create', { state: { communityId: id } });
  };

  const handleEventClick = (eventId: string) => {
    navigate(`/events/global/${eventId}`);
  };

  const fetchCommunityData = async () => {
    try {
      setLoading(true);

      const response = await fetch(`${process.env.REACT_APP_SERVER_URL}/api/communities/${id}`, {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          // Add any auth headers if needed
        },
      });

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Community not found');
        } else if (response.status === 401) {
          throw new Error('Unauthorized - please log in');
        }
        throw new Error('Failed to fetch community');
      }

      const data = await response.json();
      setCommunity(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinCommunity = async () => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_SERVER_URL}/api/communities/${id}/join`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ userId: userContextValue?.user?._id }),
        },
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Community not found');
      }

      // Refresh community data without page reload
      await fetchCommunityData();
    } catch (err) {
      throw new Error('Error joining community');
      // You could add a toast notification here
    }
  };

  const handlePromoteMember = async (userId: string) => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_SERVER_URL}/api/communities/${id}/promote`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ userId }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to promote member');
      }

      // Refresh community data without page reload
      await fetchCommunityData();
    } catch (err) {
      throw new Error('Error promoting member');
    }
  };

  const handleDemoteAdmin = async (userId: string) => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_SERVER_URL}/api/communities/${id}/demote`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userId,
            adminId: userContextValue?.user?._id, // Explicitly pass the admin ID
          }),
        },
      );

      // Get the response data regardless of status
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to demote admin');
      }

      // Refresh community data without page reload
      await fetchCommunityData();
    } catch (err) {
      throw new Error('Error demoting admin');
      // Show error message to user
    }
  };

  const toggleDropdown = (memberId: string) => {
    if (openDropdownId === memberId) {
      setOpenDropdownId(null);
    } else {
      setOpenDropdownId(memberId);
    }
  };

  const handleStartChat = () => {
    navigate(`/messaging?communityId=${id}`);
  };

  if (loading) {
    return (
      <div className='community-page'>
        <div className='loading-container'>
          <div className='loading-spinner'></div>
          <p>Loading community...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className='community-page'>
        <div className='error-container'>
          <h2>Oops! Something went wrong</h2>
          <p>{error}</p>
          <button onClick={() => navigate('/communities')} className='back-button'>
            Return to Communities
          </button>
        </div>
      </div>
    );
  }

  if (!community) {
    return (
      <div className='community-page'>
        <div className='error-container'>
          <h2>Community Not Found</h2>
          <p>The community you&apos;re looking for doesn&apos;t exist.</p>
          <button onClick={() => navigate('/communities')} className='back-button'>
            Return to Communities
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className='community-page'>
      <div className='community-header'>
        <div className='header-content'>
          <div className='header-top'>
            <h1>{community.title}</h1>
            <div className='admin-controls'>
              {isAdmin && (
                <>
                  <button className='create-event-button' onClick={handleCreateEvent}>
                    Create Event
                  </button>
                </>
              )}
              <button className='chat-button' onClick={handleStartChat}>
                Community Chat
              </button>
            </div>
          </div>
          <p className='community-description'>{community.description}</p>
          <div className='community-meta'>
            <span className='creator-info'>
              Created by <strong>{community.creator.username}</strong>
            </span>
            <span className='member-count'>
              {community.members.length} {community.members.length === 1 ? 'member' : 'members'}
            </span>
          </div>
        </div>
      </div>

      <div className='community-details'>
        {community.categories && community.categories.length > 0 && (
          <div className='community-section categories-section'>
            <h2>Categories</h2>
            <div className='categories-list'>
              {community.categories.map((category, index) => (
                <span key={index} className='category-tag'>
                  {category}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className='community-section upcoming-events-section'>
          <h2>Upcoming Events</h2>
          <div className='events-list'>
            {upcomingEvents.length > 0 ? (
              upcomingEvents.map(event => (
                <div
                  key={event._id.toString()}
                  className='event-item'
                  onClick={() => handleEventClick(event._id.toString())}>
                  <h3>{event.title}</h3>
                  <p className='event-description'>{event.description}</p>
                  <div className='event-meta'>
                    <span className='event-date'>
                      {new Date(event.eventStartDate).toLocaleDateString()}
                    </span>
                    <span className='event-capacity'>
                      {event.listRSVPUsers.length}/{event.capacity} attendees
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p className='no-events'>No upcoming events</p>
            )}
          </div>
        </div>

        <div className='community-section members-section'>
          <h2>Members</h2>
          <div className='members-list'>
            {community.members.map(member => {
              // Determine if this member is the creator (always admin)
              const isCreator = community.creator._id.toString() === member.user._id.toString();
              // Display role based on creator status or assigned role
              const displayRole = isCreator ? 'admin' : member.role;

              return (
                <div key={member.user._id} className='member-item'>
                  <div className='member-info'>
                    <span className='member-name'>{member.user.username}</span>
                    <span className={`member-role ${displayRole}`}>
                      {displayRole === 'admin' ? 'Admin' : 'Member'}
                      {isCreator && ' (Creator)'}
                    </span>
                  </div>
                  <div className='member-actions'>
                    <span className='member-join-date'>
                      Joined {new Date(member.joinedAt).toLocaleDateString()}
                    </span>

                    {/* Show role management dropdown for admins, but not for the creator or self */}
                    {isAdmin &&
                      !isCreator &&
                      member.user._id.toString() !== userContextValue?.user?._id?.toString() && (
                        <div className='role-dropdown-container'>
                          <button
                            className='role-dropdown-button'
                            onClick={() => toggleDropdown(member.user._id.toString())}>
                            Manage Role
                          </button>

                          {openDropdownId === member.user._id.toString() && (
                            <div className='role-dropdown-menu'>
                              {member.role === 'member' && (
                                <button
                                  className='dropdown-item promote'
                                  onClick={() => {
                                    handlePromoteMember(member.user._id.toString());
                                    setOpenDropdownId(null);
                                  }}>
                                  Promote to Admin
                                </button>
                              )}

                              {member.role === 'admin' &&
                                community.creator._id.toString() ===
                                  userContextValue?.user?._id?.toString() && (
                                  <button
                                    className='dropdown-item demote'
                                    onClick={() => {
                                      handleDemoteAdmin(member.user._id.toString());
                                      setOpenDropdownId(null);
                                    }}>
                                    Demote to Member
                                  </button>
                                )}
                            </div>
                          )}
                        </div>
                      )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {!isAdmin && !isMember && (
          <button className='join-community-button' onClick={handleJoinCommunity}>
            Join Community
          </button>
        )}
      </div>
    </div>
  );
};

export default CommunityPage;
