import React, { useState, useEffect, useRef } from 'react';
import './index.css';
import { useNavigate } from 'react-router-dom';
import useProfileSettings from '../../hooks/useProfileSettings';

// Define a more flexible Community type that works with both versions
type FlexibleCommunity = {
  _id: string;
  title: string;
  description: string;
  members?: Array<{
    user: string | { _id: string; username?: string };
    role: string;
  }>;
  creator?: string | { _id: string };
  admins?: string[];
  [key: string]: string | string[] | object | undefined; // More specific types
};

const ProfileSettings: React.FC = () => {
  // Local state to track if we should show success messages
  const [, setShowSuccessMessage] = useState(false);

  const {
    userData,
    loading,
    editBioMode,
    biography,
    successMessage,
    errorMessage,
    canEditProfile,
    recommendedCommunities,
    loadingRecommendations,
    loadRecommendedCommunities,
    userCommunities,
    loadingCommunities,

    setEditBioMode,
    setBiography,

    handleUpdateBiography,
    themeColor,
    handleThemeChange,
  } = useProfileSettings();

  // Add state to track joined communities
  const [, setJoinedCommunities] = useState<FlexibleCommunity[]>([]);

  // We'll fetch the interests from the API
  const [interestSuggestions, setInterestSuggestions] = useState<string[]>([]);
  const [showInterestDropdown, setShowInterestDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Add this near your other state declarations
  const [newInterest, setNewInterest] = useState('');

  // Add this near your other state declarations
  const [localSuccessMessage, setLocalSuccessMessage] = useState('');

  // Add this near your other state declarations
  const [localErrorMessage, setLocalErrorMessage] = useState('');

  // Add this state variable
  const [isUsingRandomRecommendations] = useState(false);

  const [filteredInterests, setFilteredInterests] = useState<string[]>([]);

  // Add this state to track if we've reached the interest limit
  const [interestLimitReached, setInterestLimitReached] = useState(false);

  // Add this state to track interests locally
  const [localInterests, setLocalInterests] = useState<string[]>(userData?.interests || []);

  // Add a state for tracking if we need to force refresh
  const [refreshKey, setRefreshKey] = useState(0);

  // Add this state to track joined community IDs
  const [, setJoinedCommunityIds] = useState<string[]>([]);

  // Add this near the top of your component
  const navigate = useNavigate();

  // Load joined community IDs on component mount
  useEffect(() => {
    try {
      // Try to load from localStorage
      const savedIds = localStorage.getItem('joinedCommunityIds');
      if (savedIds) {
        const parsedIds = JSON.parse(savedIds);
        if (Array.isArray(parsedIds)) {
          setJoinedCommunityIds(parsedIds);
        }
      }
    } catch (err) {
      throw new Error('Error loading joined community IDs');
    }
  }, []);

  // Add this useEffect to handle URL parameters for forcing refresh
  useEffect(() => {
    // Check if we have a refresh parameter in the URL
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.has('refresh')) {
      setRefreshKey(prev => prev + 1);

      // Remove the parameter from URL without reloading
      const newUrl = window.location.pathname;
      window.history.replaceState({}, document.title, newUrl);
    }
  }, []);

  // Add this useEffect to reload data when component mounts or refreshKey changes
  useEffect(() => {
    // Function to load all data
    const loadAllData = async () => {
      // Load joined communities from storage
      try {
        const savedCommunities = localStorage.getItem('joinedCommunities');
        if (savedCommunities) {
          const parsedCommunities = JSON.parse(savedCommunities);
          if (Array.isArray(parsedCommunities)) {
            setJoinedCommunities(parsedCommunities);
          }
        }
      } catch (err) {
        throw new Error('Error loading joined communities from localStorage');
      }

      // Load interests from localStorage if available
      try {
        if (userData && userData._id) {
          const storageKey = `userInterests_${userData._id}`;
          const savedInterests = localStorage.getItem(storageKey);

          if (savedInterests) {
            const parsedInterests = JSON.parse(savedInterests);
            if (Array.isArray(parsedInterests)) {
              setLocalInterests(parsedInterests);

              // Also update userData if it exists
              if (userData) {
                userData.interests = parsedInterests;
              }
            }
          }
        }
      } catch (err) {
        throw new Error('Error loading interests from localStorage');
      }

      // Reload recommendations if available
      if (loadRecommendedCommunities) {
        try {
          await loadRecommendedCommunities();
        } catch (err) {
          throw new Error('Error loading recommendations');
        }
      }
    };

    loadAllData();
  }, [loadRecommendedCommunities, refreshKey, userData]);

  // Fetch the available interests
  useEffect(() => {
    // Define the interests directly here since we can't import them
    const availableInterests = [
      // Main categories
      'Technology',
      'Gaming',
      'Sports',
      'Music',
      'Art',
      'Education',
      'Science',
      'Entertainment',
      'Food',
      'Travel',

      // Technology category
      'Programming',
      'Software',
      'Computers',
      'AI',
      'Robotics',
      'Cybersecurity',
      'Web Development',
      'Mobile',
      'Gadgets',
      'Electronics',
      'Tech',

      // Gaming category
      'Video Games',
      'Board Games',
      'Esports',
      'RPG',
      'FPS',
      'MMORPG',
      'Strategy Games',
      'Games',

      // Sports category
      'Football',
      'Soccer',
      'Basketball',
      'Baseball',
      'Tennis',
      'Golf',
      'Hockey',
      'Fitness',
      'Exercise',
      'Athletics',
      'Olympics',

      // Music category
      'Songs',
      'Artists',
      'Bands',
      'Concerts',
      'Festivals',
      'Instruments',
      'Rock',
      'Pop',
      'Jazz',
      'Classical',
      'Hip Hop',
      'Rap',

      // Art category
      'Painting',
      'Drawing',
      'Sculpture',
      'Photography',
      'Design',
      'Graphic Design',
      'Animation',
      'Crafts',
      'Architecture',

      // Education category
      'Learning',
      'Teaching',
      'School',
      'College',
      'University',
      'Academic',
      'Courses',
      'Training',
      'Languages',
      'History',
      'Literature',
      'Philosophy',

      // Science category
      'Physics',
      'Chemistry',
      'Biology',
      'Astronomy',
      'Space',
      'Medicine',
      'Research',
      'Mathematics',
      'Math',
      'Engineering',
      'Environment',
      'Climate',

      // Entertainment category
      'Movies',
      'Film',
      'TV',
      'Television',
      'Shows',
      'Series',
      'Comedy',
      'Drama',
      'Anime',
      'Comics',
      'Celebrities',
      'Streaming',

      // Food category
      'Cooking',
      'Recipes',
      'Baking',
      'Cuisine',
      'Restaurants',
      'Dining',
      'Culinary',
      'Nutrition',
      'Vegetarian',
      'Vegan',
      'Desserts',
      'Beverages',
      'Drinks',

      // Travel category
      'Tourism',
      'Destinations',
      'Vacations',
      'Adventure',
      'Hiking',
      'Backpacking',
      'Sightseeing',
      'Culture',
      'International',
      'Hotels',
      'Transportation',
      'Cruises',
    ].sort();

    setInterestSuggestions(availableInterests);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowInterestDropdown(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Update this useEffect to check for interest limit
  useEffect(() => {
    if (userData && userData.interests) {
      // Check if we've reached the limit
      const limitReached = userData.interests.length >= 10;
      setInterestLimitReached(limitReached);

      // Filter interests based on input and limit
      if (interestSuggestions) {
        const filtered = interestSuggestions.filter(suggestion => {
          // Don't show suggestions if we've reached the limit
          if (limitReached) {
            return false;
          }

          // Filter based on input and existing interests
          return (
            suggestion.toLowerCase().includes((newInterest || '').toLowerCase()) &&
            (userData.interests ? !userData.interests.includes(suggestion) : true)
          );
        });

        setFilteredInterests(filtered);
      }
    }
  }, [newInterest, interestSuggestions, userData, refreshKey]);

  // Only show success messages after user interaction
  useEffect(() => {
    // Don't show success messages on initial render
    const timer = setTimeout(() => {
      setShowSuccessMessage(true);
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  // Add this function to check if user is a member of a community based on server data
  const isServerMember = (communityId: string) => {
    if (!userCommunities) return false;

    return userCommunities.some(community => community._id === communityId);
  };

  // Filter out already joined communities
  const filteredCommunities = recommendedCommunities.filter(
    community => !isServerMember(community._id),
  );

  // Add this useEffect to clear localStorage community data on component mount
  useEffect(() => {
    // Clear all localStorage community data
    try {
      // Remove all community-related localStorage items
      localStorage.removeItem('joinedCommunities');
      localStorage.removeItem('joinedCommunityIds');

      // Clear any individual community flags
      const keys = Object.keys(localStorage);
      keys.forEach(key => {
        if (key.includes('community') || key.includes('Community')) {
          localStorage.removeItem(key);
        }
      });
    } catch (err) {
      throw new Error('Error clearing localStorage');
    }

    // Force refresh to update UI
    setRefreshKey(prev => prev + 1);
  }, []);

  // Add this function to fetch user communities after joining
  const fetchUserCommunitiesAfterJoin = async () => {
    try {
      if (!userData || !userData._id) return;

      const response = await fetch(
        `${process.env.REACT_APP_SERVER_URL}/api/communities/user/${userData._id}`,
        {
          method: 'GET',
          credentials: 'include',
        },
      );

      if (!response.ok) {
        throw new Error('Failed to fetch user communities');
      }

      const data = await response.json();
      // Update local state directly
      if (userCommunities) {
        // Create a new reference to trigger re-render
        const updatedCommunities = [...data];
        // We can't use setUserCommunities directly, so we'll update the reference
        userCommunities.length = 0;
        updatedCommunities.forEach(community => {
          userCommunities.push(community);
        });
      }

      // Force refresh
      setRefreshKey(prev => prev + 1);
    } catch (error) {
      throw new Error('Error fetching user communities');
    }
  };

  // Update the handleJoinCommunity function to use our local function
  const handleJoinCommunity = async (communityId: string) => {
    if (!userData || !userData._id) {
      throw new Error('User data not available');
    }

    try {
      // Find the community in recommendedCommunities
      const communityToJoin = recommendedCommunities?.find(c => c._id === communityId);

      if (!communityToJoin) {
        throw new Error('Community not found in recommendations');
      }

      // Make server request to join the community
      const response = await fetch(
        `${process.env.REACT_APP_SERVER_URL}/api/communities/${communityId}/join`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({
            userId: userData._id.toString(),
            communityId,
          }),
        },
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to join community');
      }

      // Add to userCommunities immediately for UI update
      if (userCommunities) {
        userCommunities.push(communityToJoin);
      }

      // Show success message
      setLocalSuccessMessage(`Successfully joined ${communityToJoin.title}!`);
      setTimeout(() => setLocalSuccessMessage(''), 3000);

      // Force refresh to update UI
      setRefreshKey(prev => prev + 1);

      // Replace fetchUserCommunities with our local function
      await fetchUserCommunitiesAfterJoin();

      return true;
    } catch (error) {
      setLocalErrorMessage(error instanceof Error ? error.message : 'Failed to join community');
      setTimeout(() => setLocalErrorMessage(''), 3000);
      return false;
    }
  };

  // Do the same for handleLeaveCommunity
  const handleLeaveCommunity = async (communityId: string) => {
    if (!userData || !userData._id) {
      return false;
    }

    try {
      // Make server request to leave the community
      const response = await fetch(
        `${process.env.REACT_APP_SERVER_URL}/api/communities/${communityId}/leave`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({
            userId: userData._id.toString(),
            communityId,
          }),
        },
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to leave community');
      }

      // Remove from userCommunities immediately for UI update
      if (userCommunities) {
        const updatedCommunities = userCommunities.filter(c => c._id !== communityId);
        // Replace the contents of userCommunities
        userCommunities.length = 0;
        updatedCommunities.forEach(community => {
          userCommunities.push(community);
        });
      }

      // Show success message
      setLocalSuccessMessage('Successfully left community!');
      setTimeout(() => setLocalSuccessMessage(''), 3000);

      // Force refresh to update UI
      setRefreshKey(prev => prev + 1);

      // Replace fetchUserCommunities with our local function
      await fetchUserCommunitiesAfterJoin();

      return true;
    } catch (error) {
      setLocalErrorMessage(error instanceof Error ? error.message : 'Failed to leave community');
      setTimeout(() => setLocalErrorMessage(''), 3000);
      return false;
    }
  };
  // Update the displayUserCommunities function
  const displayUserCommunities = () => {
    if (!userCommunities || userCommunities.length === 0) {
      return <p>You have not joined any communities yet.</p>;
    }

    const handleCommunityClick = (e: React.MouseEvent, communityId: string) => {
      e.preventDefault();
      e.stopPropagation();
      navigate(`/communities/${communityId}`);
    };

    return (
      <div className='user-communities-list'>
        {userCommunities.map(community => {
          // Check if user is the creator using type assertion
          const communityWithCreator = community as unknown as {
            creator?: string | { _id: string };
          };

          const isCreator =
            communityWithCreator.creator &&
            ((typeof communityWithCreator.creator === 'string' &&
              communityWithCreator.creator.toString() === userData?._id?.toString()) ||
              (typeof communityWithCreator.creator === 'object' &&
                communityWithCreator.creator._id.toString() === userData?._id?.toString()));

          // Find user's membership
          const userMembership = community.members?.find(
            m =>
              (typeof m.user === 'string' ? m.user : m.user._id).toString() ===
              userData?._id?.toString(),
          );

          // Determine role to display
          const roleDisplay = userMembership?.role === 'admin' || isCreator ? 'Admin' : 'Member';

          return (
            <div
              key={community._id}
              className='community-card'
              onClick={e => handleCommunityClick(e, community._id)}
              style={{ cursor: 'pointer' }}>
              <div className='community-info'>
                <h4>{community.title}</h4>
                <p>{community.description}</p>
              </div>
              <div className='community-actions'>
                <span className={`role-badge ${roleDisplay.toLowerCase()}`}>
                  {roleDisplay}
                  {isCreator ? ' (Creator)' : ''}
                </span>
                {canEditProfile && !isCreator && (
                  <button
                    className='leave-button'
                    onClick={e => {
                      e.stopPropagation(); // Prevent navigation
                      handleLeaveCommunity(community._id);
                    }}>
                    Leave
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  // Update the displayRecommendedCommunities function
  const displayRecommendedCommunities = () => {
    if (!recommendedCommunities || recommendedCommunities.length === 0) {
      return <p>No recommended communities found.</p>;
    }

    if (filteredCommunities.length === 0) {
      return <p>You have joined all recommended communities!</p>;
    }

    const handleCommunityClick = (e: React.MouseEvent, communityId: string) => {
      e.preventDefault();
      e.stopPropagation();
      navigate(`/communities/${communityId}`);
    };

    return (
      <div className='communities-grid'>
        {filteredCommunities.map(community => (
          <div
            key={`${community._id}-${refreshKey}`}
            className='community-card'
            onClick={e => handleCommunityClick(e, community._id)}
            style={{ cursor: 'pointer' }}>
            <h3>{community.title}</h3>
            <p>{community.description}</p>
            <div className='community-footer'>
              <button
                className='join-button'
                onClick={e => {
                  e.stopPropagation(); // Prevent navigation
                  handleJoinCommunity(community._id);
                }}>
                Join
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  };

  // Update the removeInterest function to update interestLimitReached
  const removeInterest = async (interest: string) => {
    if (!userData || !userData.interests) return;

    // Filter out the interest to remove
    const updatedInterests = userData.interests.filter(i => i !== interest);

    // Update local state immediately
    userData.interests = updatedInterests;

    // Save to localStorage
    if (userData._id) {
      const storageKey = `userInterests_${userData._id}`;
      localStorage.setItem(storageKey, JSON.stringify(updatedInterests));
    }

    // Update interest limit flag
    setInterestLimitReached(updatedInterests.length >= 10);

    // Force refresh
    setRefreshKey(prev => prev + 1);
  };

  // Add this useEffect to clear success messages on mount
  useEffect(() => {
    // Find and remove any success message elements
    const successElements = document.querySelectorAll('.success-message');
    successElements.forEach(element => {
      element.remove();
    });

    // Clear any programmatic success messages
    setLocalSuccessMessage('');
  }, []);

  // Add this useEffect to override the success message component
  useEffect(() => {
    // Try to find the success message component in the DOM
    const successMessageContainer = document.querySelector('.success-message-container');
    if (successMessageContainer) {
      // Clear its contents
      (successMessageContainer as HTMLElement).innerHTML = '';

      // Or hide it completely
      (successMessageContainer as HTMLElement).style.display = 'none';
    }

    // Clear any programmatic success messages
    setLocalSuccessMessage('');
  }, [refreshKey]); // Run this whenever the component refreshes

  // Add the displayInterests function that was missing
  const displayInterests = () => {
    if (!userData || !userData.interests || userData.interests.length === 0) {
      return <p>No interests added yet.</p>;
    }

    return (
      <div className='interests-container'>
        {userData.interests.map((interest, index) => (
          <div
            key={`${interest}-${index}`}
            className='interest-tag'
            style={{
              display: 'inline-block',
              background: '#e0e0e0',
              padding: '4px 10px',
              borderRadius: '16px',
              margin: '0 8px 8px 0',
              fontSize: '14px',
              position: 'relative',
            }}>
            {interest}
            <button
              onClick={() => removeInterest(interest)}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                marginLeft: '6px',
                fontSize: '14px',
                color: '#666',
                padding: '0 4px',
              }}>
              ×
            </button>
          </div>
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <div className='page-container'>
        <div className='profile-card'>
          <h2>Loading user data...</h2>
        </div>
      </div>
    );
  }

  // Add a visual indicator for success/error messages
  const MessageDisplay = () => {
    if (localSuccessMessage) {
      return (
        <div
          style={{
            padding: '10px',
            backgroundColor: '#d4edda',
            color: '#155724',
            borderRadius: '4px',
            marginTop: '10px',
          }}>
          {localSuccessMessage}
        </div>
      );
    }

    if (localErrorMessage) {
      return (
        <div
          style={{
            padding: '10px',
            backgroundColor: '#f8d7da',
            color: '#721c24',
            borderRadius: '4px',
            marginTop: '10px',
          }}>
          {localErrorMessage}
        </div>
      );
    }

    return null;
  };

  return (
    <div className='page-container'>
      <div className='profile-card'>
        <h2>Profile</h2>
        <MessageDisplay />
        {(successMessage || localSuccessMessage) && (
          <p className='success-message'>{successMessage || localSuccessMessage}</p>
        )}
        {(errorMessage || localErrorMessage) && (
          <p className='error-message'>{errorMessage || localErrorMessage}</p>
        )}
        {userData ? (
          <>
            <h4>General Information</h4>
            <p>
              <strong>Username:</strong> {userData.username}
            </p>

            {/* ---- Biography Section ---- */}
            {!editBioMode && (
              <p>
                <strong>Biography:</strong> {userData.bio || 'No biography yet.'}
                {canEditProfile && (
                  <button
                    className='login-button'
                    style={{ marginLeft: '1rem' }}
                    onClick={() => {
                      setEditBioMode(true);
                      setBiography(userData.bio || '');
                    }}>
                    Edit
                  </button>
                )}
              </p>
            )}

            {editBioMode && canEditProfile && (
              <div style={{ margin: '1rem 0' }}>
                <input
                  className='input-text'
                  type='text'
                  value={biography}
                  onChange={e => setBiography(e.target.value)}
                />
                <button
                  className='login-button'
                  style={{ marginLeft: '1rem' }}
                  onClick={handleUpdateBiography}>
                  Save
                </button>
                <button
                  className='delete-button'
                  style={{ marginLeft: '1rem' }}
                  onClick={() => setEditBioMode(false)}>
                  Cancel
                </button>
              </div>
            )}

            <p>
              <strong>Date Joined:</strong>{' '}
              {userData.dateJoined ? new Date(userData.dateJoined).toLocaleDateString() : 'N/A'}
            </p>

            {/* ---- Interests Section ---- */}
            <div className='interests-section'>
              <h4>
                Your Interests
                <span
                  style={{
                    fontSize: '0.8rem',
                    color: localInterests.length >= 10 ? 'red' : 'gray',
                  }}>
                  ({localInterests.length}/10)
                </span>
              </h4>

              {/* Display interests without remove buttons if not the user's profile */}
              {!canEditProfile ? (
                <div className='interests-container'>
                  {userData?.interests && userData.interests.length > 0 ? (
                    userData.interests.map((interest, index) => (
                      <div
                        key={`${interest}-${index}`}
                        className='interest-tag'
                        style={{
                          display: 'inline-block',
                          background: '#e0e0e0',
                          padding: '4px 10px',
                          borderRadius: '16px',
                          margin: '0 8px 8px 0',
                          fontSize: '14px',
                          position: 'relative',
                        }}>
                        {interest}
                      </div>
                    ))
                  ) : (
                    <p>No interests added yet.</p>
                  )}
                </div>
              ) : (
                /* Show interests with remove buttons if it's the user's profile */
                displayInterests()
              )}

              {/* Only show add interest input if it's the user's profile */}
              {canEditProfile && !interestLimitReached && (
                <div
                  className='add-interest-container'
                  ref={dropdownRef}
                  style={{ position: 'relative' }}>
                  <input
                    type='text'
                    className='input-text'
                    placeholder='Add a new interest...'
                    value={newInterest}
                    onChange={e => {
                      setNewInterest(e.target.value);
                      setShowInterestDropdown(true);
                    }}
                    onClick={() => setShowInterestDropdown(true)}
                    style={{ width: '100%' }}
                  />

                  {showInterestDropdown && (
                    <div
                      className='interest-dropdown'
                      style={{
                        position: 'absolute',
                        top: '100%',
                        left: 0,
                        right: 0,
                        background: 'white',
                        border: '1px solid #ddd',
                        borderRadius: '4px',
                        zIndex: 10,
                        maxHeight: '200px',
                        overflowY: 'auto',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                      }}>
                      {filteredInterests.length > 0 ? (
                        filteredInterests.map(suggestion => (
                          <div
                            key={suggestion}
                            className='interest-suggestion'
                            onClick={async () => {
                              if (userData && userData.interests) {
                                // Check if we've reached the limit
                                if (userData.interests.length >= 10) {
                                  setLocalErrorMessage('You can only add up to 10 interests');
                                  setTimeout(() => setLocalErrorMessage(''), 3000);
                                  setShowInterestDropdown(false);
                                  return;
                                }

                                // Add the interest locally
                                const updatedInterests = [...userData.interests, suggestion];
                                userData.interests = updatedInterests;

                                // Save to localStorage only
                                if (userData._id) {
                                  const storageKey = `userInterests_${userData._id}`;
                                  localStorage.setItem(
                                    storageKey,
                                    JSON.stringify(updatedInterests),
                                  );
                                }

                                setNewInterest('');

                                // NO SUCCESS MESSAGE HERE

                                // Force refresh
                                setRefreshKey(prev => prev + 1);
                              }
                              setShowInterestDropdown(false);
                            }}
                            style={{
                              padding: '8px 12px',
                              cursor: 'pointer',
                              borderBottom: '1px solid #eee',
                            }}>
                            {suggestion}
                          </div>
                        ))
                      ) : (
                        <div className='no-suggestions' style={{ padding: '8px 12px' }}>
                          No matching interests found
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {canEditProfile && interestLimitReached && (
                <p style={{ color: 'red', fontSize: '0.9rem' }}>
                  You have reached the maximum of 10 interests. Remove some to add new ones.
                </p>
              )}
            </div>

            {/* ---- User's Communities Section ---- */}
            <div className='communities-section'>
              <div className='section-header'>
                <h3>My Communities</h3>
              </div>

              {loadingCommunities ? (
                <div className='loading-container'>
                  <p>Loading your communities...</p>
                </div>
              ) : (
                displayUserCommunities()
              )}
            </div>

            {/* ---- Recommended Communities Section ---- */}
            {canEditProfile && ( // Only show for the logged-in user's own profile
              <div className='recommended-communities'>
                <h4>Recommended Communities</h4>
                {isUsingRandomRecommendations && (
                  <p className='note'>
                    Showing random communities as we could not find matches for your interests.
                  </p>
                )}
                {loadingRecommendations ? (
                  <p>Finding communities for you...</p>
                ) : (
                  displayRecommendedCommunities()
                )}
              </div>
            )}

            {/* Theme Settings Section */}
            {canEditProfile && (
              <div className='theme-settings'>
                <h3>Theme Settings</h3>
                <div className='color-picker'>
                  <label htmlFor='themeColor'>Brand Color:</label>
                  <input
                    type='color'
                    id='themeColor'
                    value={themeColor}
                    onChange={e => handleThemeChange(e.target.value)}
                  />
                </div>
              </div>
            )}
          </>
        ) : (
          <p>No user data available. Please log in again.</p>
        )}
      </div>
    </div>
  );
};

export default ProfileSettings;
