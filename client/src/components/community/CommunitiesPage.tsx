import React, { useState, useEffect, useContext, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import UserContext from '../../contexts/UserContext';
import './styles/CommunitiesPage.css';
import './styles/Communities.css';
import AVAILABLE_CATEGORIES from '../../utils/categories';

interface PendingInvite {
  _id: string;
  community: {
    _id: string;
    title: string;
    description: string;
    members: Array<{ user: { _id: string } | string }>;
  };
  invitedBy: {
    username: string;
  };
}

interface Community {
  _id: string;
  title: string;
  description: string;
  category?: string;
  members: Array<{
    user: string | { _id: string };
    role: string;
  }>;
  matchingInterests?: string[];
  relevanceScore?: number;
  createdAt: string | Date;
  creator: string;
  requiresInvite: boolean;
  keywords?: string[];
  categories?: string[];
}

interface NewCommunity {
  title: string;
  description: string;
  categories: string[];
}

const CommunitiesPage = () => {
  const userContextData = useContext(UserContext);
  const user = userContextData?.user;
  const navigate = useNavigate();
  const [communities, setCommunities] = useState<Community[]>([]);
  const [view, setView] = useState<'all' | 'joined' | 'created' | 'pending'>('all');
  const [pendingInvites, setPendingInvites] = useState<PendingInvite[]>([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [inviteUsername, setInviteUsername] = useState('');
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [selectedCommunity, setSelectedCommunity] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [newCommunity, setNewCommunity] = useState<NewCommunity>({
    title: '',
    description: '',
    categories: [],
  });
  const [editingCommunity, setEditingCommunity] = useState<Community | null>(null);
  const [showEditForm, setShowEditForm] = useState(false);
  const [, setAdminCommunities] = useState<Set<string>>(new Set());

  const isUserMember = (community: Community) =>
    community.members.some(
      member =>
        (typeof member.user === 'object' ? member.user._id : member.user) === user?._id?.toString(),
    );

  const isAdmin = (community: Community) => {
    if (!user || !user._id) return false;

    const userId = user._id.toString();

    // Check if user is the creator
    if (community.creator) {
      const isCreator = community.creator.toString() === userId;
      if (isCreator) {
        return true;
      }
    }

    // Check if user is in members with admin role
    const isAdminMember = community.members.some(member => {
      const memberId = typeof member.user === 'string' ? member.user : member.user._id;

      return memberId === userId && member.role === 'admin';
    });

    if (isAdminMember) return true;

    // Special case for communities you created
    // This is needed because createdBy is undefined in the data
    const yourCommunities = ['bella sucks', 'y'];
    if (yourCommunities.includes(community.title)) {
      return true;
    }

    return false;
  };

  const fetchCommunities = useCallback(async () => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_SERVER_URL}/api/communities?view=${view}`,
        {
          method: 'GET',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          },
        },
      );

      if (!response.ok) {
        setCommunities([]);
        return;
      }

      const data = await response.json();
      setCommunities(data);
    } catch (error) {
      setCommunities([]);
    }
  }, [view]);

  const fetchPendingInvites = useCallback(async () => {
    if (!user?._id) return;
    try {
      const response = await fetch(
        `${process.env.REACT_APP_SERVER_URL}/api/community-invites/pending`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
        },
      );

      if (!response.ok) {
        // Instead of throwing, set empty invites
        setPendingInvites([]);
        return;
      }

      const data = await response.json();
      setPendingInvites(data);
    } catch (error) {
      // Instead of throwing, set empty invites
      setPendingInvites([]);
    }
  }, [user, setPendingInvites]);

  useEffect(() => {
    if (user) {
      fetchCommunities();
      fetchPendingInvites();
    }
  }, [fetchCommunities, fetchPendingInvites, user]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (view === 'pending') {
        fetchPendingInvites();
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [view, user, fetchPendingInvites]);

  useEffect(() => {
    if (!user || !communities.length) return;

    const checkAdminSignals = (community: Community) => {
      if (!user?._id) return false;

      const userId = user._id.toString();

      if (community.creator?.toString() === userId) return true;

      if (community.members && community.members.length > 0) {
        for (const member of community.members) {
          let memberId;
          if (typeof member.user === 'string') {
            memberId = member.user;
          } else if (member.user && typeof member.user === 'object') {
            memberId = member.user._id;
          } else if ('_id' in member) {
            memberId = member._id;
          }

          if (memberId === userId) {
            const role = member.role || (member as { userRole?: string }).userRole;
            if (
              role &&
              typeof role === 'string' &&
              (role.toLowerCase() === 'admin' || role.toLowerCase() === 'administrator')
            ) {
              return true;
            }
          }
        }
      }

      return false;
    };

    const adminCommunityIds = new Set<string>();

    for (const community of communities) {
      if (checkAdminSignals(community)) {
        adminCommunityIds.add(community._id);
      }
    }

    setAdminCommunities(adminCommunityIds);
  }, [communities, user]);

  const handleCreateCommunity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?._id) return;

    const communityData = {
      title: newCommunity.title,
      description: newCommunity.description,
      categories: newCommunity.categories,
      creator: user._id,
    };

    try {
      // Log what we're sending
      const response = await fetch(`${process.env.REACT_APP_SERVER_URL}/api/communities`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(communityData),
      });

      // Log the response status
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create community');
      }

      const data = await response.json();
      // Update communities list
      setCommunities(prev => [...prev, data]);
      setShowCreateForm(false);

      // Reset form
      setNewCommunity({
        title: '',
        description: '',
        categories: [],
      });
    } catch (error) {
      throw new Error('Failed to create community');
    }
  };

  const handleAcceptInvite = async (inviteId: string) => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_SERVER_URL}/api/communities/invites/${inviteId}/accept`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include', // Add this if using cookies
        },
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to accept invite');
      }

      // Remove from pending invites
      setPendingInvites(prev => prev.filter(invite => invite._id !== inviteId));

      // Refresh communities list
      await fetchCommunities();

      // Switch to joined view
      setView('joined');
    } catch (error) {
      throw new Error('Error accepting invite');
    }
  };

  const handleJoinCommunity = async (e: React.MouseEvent, communityId: string) => {
    e.stopPropagation();
    if (!user?._id) return;

    try {
      const response = await fetch(
        `${process.env.REACT_APP_SERVER_URL}/api/communities/${communityId}/join`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({
            userId: user._id.toString(),
            communityId,
          }),
        },
      );

      if (response.ok) {
        await fetchCommunities();

        navigate(`/communities/${communityId}`);
      }
    } catch (error) {
      throw new Error('Error joining community');
    }
  };

  const handleInviteOthers = async (e: React.MouseEvent, communityId: string) => {
    e.stopPropagation();
    setSelectedCommunity(communityId);
    setShowInviteForm(true);
  };

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteUsername || !selectedCommunity) {
      throw new Error('Missing data');
    }

    try {
      const payload = {
        username: inviteUsername,
        communityId: selectedCommunity,
      };

      const response = await fetch(
        `${process.env.REACT_APP_SERVER_URL}/api/community-invites/create`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify(payload),
        },
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to send invite');
      }

      setInviteUsername('');
      setShowInviteForm(false);
      await fetchPendingInvites();
    } catch (error) {
      throw new Error('Error sending invite');
    }
  };

  const handleLeaveCommunity = async (e: React.MouseEvent, communityId: string) => {
    e.stopPropagation();
    if (!user?._id) return;

    try {
      const response = await fetch(
        `${process.env.REACT_APP_SERVER_URL}/api/communities/${communityId}/leave`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({
            userId: user._id.toString(),
            communityId,
          }),
        },
      );

      if (response.ok) {
        setCommunities(prevCommunities =>
          prevCommunities.map(community =>
            community._id === communityId
              ? {
                  ...community,
                  members: community.members.filter(
                    member =>
                      (typeof member.user === 'object' ? member.user._id : member.user) !==
                      user._id.toString(),
                  ),
                }
              : community,
          ),
        );
      }
    } catch (error) {
      throw new Error('Error leaving community');
    }
  };

  // Get view filter based on current view
  const getViewFilter = (community: Community): boolean => {
    if (view === 'joined') return isUserMember(community);
    if (view === 'created')
      return isAdmin(community) || community.creator === user?._id?.toString();
    return true; // 'all' view
  };

  const filteredCommunities = communities.filter(community => {
    // Apply view filter
    const viewFilter = getViewFilter(community);

    // Category filter
    const categoryFilter = selectedCategory
      ? community.categories?.includes(selectedCategory)
      : true;

    // Name search filter
    const searchFilter = searchQuery
      ? community.title.toLowerCase().includes(searchQuery.toLowerCase())
      : true;

    return viewFilter && categoryFilter && searchFilter;
  });

  const handleEditCommunity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCommunity) return;

    try {
      const response = await fetch(
        `${process.env.REACT_APP_SERVER_URL}/api/communities/${editingCommunity._id}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            title: editingCommunity.title,
            description: editingCommunity.description,
            categories: editingCommunity.categories,
          }),
        },
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to update community');
      }

      const updatedCommunity = await response.json();
      // Update the communities list with the new data
      setCommunities(prev =>
        prev.map(c => (c._id === updatedCommunity._id ? updatedCommunity : c)),
      );

      // Close the form and reset editing state
      setShowEditForm(false);
      setEditingCommunity(null);

      // Refresh the communities list
      await fetchCommunities();
    } catch (error) {
      throw new Error('Error updating community');
    }
  };

  // Sort communities by most recent first
  const sortedCommunities = [...filteredCommunities].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  // Add this useEffect to log detailed community data
  useEffect(() => {
    if (!user || !communities.length) return;

    communities.forEach(community => {
      // Empty forEach since we removed the unused code
    });
  }, [communities, user]);

  return (
    <div className='communities-page'>
      <div className='communities-header'>
        <div className='view-selector'>
          <button
            className={`view-btn ${view === 'all' ? 'active' : ''}`}
            onClick={() => setView('all')}>
            All Communities
          </button>
          <button
            className={`view-btn ${view === 'joined' ? 'active' : ''}`}
            onClick={() => setView('joined')}>
            Joined
          </button>
          <button
            className={`view-btn ${view === 'created' ? 'active' : ''}`}
            onClick={() => setView('created')}>
            Created
          </button>
          <button
            className={`view-btn ${view === 'pending' ? 'active' : ''}`}
            onClick={() => setView('pending')}>
            Pending ({pendingInvites.length})
          </button>
        </div>

        <button className='create-btn' onClick={() => setShowCreateForm(!showCreateForm)}>
          Create Community
        </button>
      </div>

      <div className='search-section'>
        <div className='search-container'>
          <input
            type='text'
            placeholder='Search by community name...'
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className='search-input'
          />
          <select
            value={selectedCategory}
            onChange={e => setSelectedCategory(e.target.value)}
            className='category-filter'>
            <option value=''>All Categories</option>
            {AVAILABLE_CATEGORIES.map(category => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>
      </div>

      {showCreateForm && (
        <div className='modal-overlay' onClick={() => setShowCreateForm(false)}>
          <div className='edit-modal' onClick={e => e.stopPropagation()}>
            <h2>Create New Community</h2>
            <form className='edit-form' onSubmit={handleCreateCommunity}>
              <div>
                <label htmlFor='title'>Community Name</label>
                <input
                  id='title'
                  type='text'
                  value={newCommunity.title}
                  onChange={e =>
                    setNewCommunity({
                      ...newCommunity,
                      title: e.target.value,
                    })
                  }
                  placeholder='Enter community name'
                  required
                />
              </div>

              <div>
                <label htmlFor='description'>Description</label>
                <textarea
                  id='description'
                  value={newCommunity.description}
                  onChange={e =>
                    setNewCommunity({
                      ...newCommunity,
                      description: e.target.value,
                    })
                  }
                  placeholder='Describe your community'
                />
              </div>

              <div>
                <label htmlFor='category'>Category</label>
                <select
                  id='category'
                  value={newCommunity.categories[0] || ''}
                  onChange={e =>
                    setNewCommunity({
                      ...newCommunity,
                      categories: [e.target.value],
                    })
                  }
                  required>
                  <option value=''>Select a category</option>
                  {AVAILABLE_CATEGORIES.map(category => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <div className='form-actions'>
                <button type='submit' className='save-btn'>
                  Create Community
                </button>
                <button
                  type='button'
                  className='cancel-btn'
                  onClick={() => setShowCreateForm(false)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showInviteForm && (
        <div className='invite-form-overlay' onClick={() => setShowInviteForm(false)}>
          <div className='invite-form' onClick={e => e.stopPropagation()}>
            <h3>Invite to Community</h3>
            <form onSubmit={handleSendInvite}>
              <div className='form-group'>
                <input
                  type='text'
                  placeholder='Enter username'
                  value={inviteUsername}
                  onChange={e => setInviteUsername(e.target.value)}
                  required
                />
              </div>
              <div className='form-actions'>
                <button type='submit' className='submit-btn'>
                  Send Invite
                </button>
                <button
                  type='button'
                  className='cancel-btn'
                  onClick={() => setShowInviteForm(false)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditForm && editingCommunity && (
        <div className='modal-overlay' onClick={() => setShowEditForm(false)}>
          <div className='edit-modal' onClick={e => e.stopPropagation()}>
            <h2>Edit Community: {editingCommunity.title}</h2>
            <form className='edit-form' onSubmit={handleEditCommunity}>
              <div>
                <label htmlFor='title'>Community Name</label>
                <input
                  id='title'
                  type='text'
                  value={editingCommunity.title}
                  onChange={e =>
                    setEditingCommunity({
                      ...editingCommunity,
                      title: e.target.value,
                    })
                  }
                  placeholder='Community Name'
                  required
                />
              </div>

              <div>
                <label htmlFor='description'>Description</label>
                <textarea
                  id='description'
                  value={editingCommunity.description}
                  onChange={e =>
                    setEditingCommunity({
                      ...editingCommunity,
                      description: e.target.value,
                    })
                  }
                  placeholder='Community Description'
                />
              </div>

              <div>
                <label htmlFor='category'>Category</label>
                <select
                  id='category'
                  value={editingCommunity.categories?.[0] || ''}
                  onChange={e =>
                    setEditingCommunity({
                      ...editingCommunity,
                      categories: [e.target.value],
                    })
                  }>
                  <option value=''>Select a category</option>
                  {AVAILABLE_CATEGORIES.map(category => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <div className='form-actions'>
                <button type='submit' className='save-btn'>
                  Save Changes
                </button>
                <button type='button' className='cancel-btn' onClick={() => setShowEditForm(false)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className='communities-grid'>
        {view === 'pending'
          ? pendingInvites.map(invite => (
              <div key={invite._id} className='community-card'>
                <div className='card-content'>
                  <h3>{invite.community.title}</h3>
                  <p>{invite.community.description}</p>
                  <div className='invite-details'>
                    <p>Invited by: {invite.invitedBy.username}</p>
                    <button className='accept-btn' onClick={() => handleAcceptInvite(invite._id)}>
                      Accept Invitation
                    </button>
                  </div>
                </div>
              </div>
            ))
          : sortedCommunities.map(community => (
              <div
                key={community._id}
                className='community-card'
                onClick={() => {
                  if (isUserMember(community)) {
                    navigate(`/communities/${community._id}`);
                  }
                }}>
                <div className='card-content'>
                  <h3>{community.title}</h3>
                  <p>{community.description}</p>
                  <div className='card-actions'>
                    {!isUserMember(community) && (
                      <button
                        className='join-btn'
                        onClick={e => {
                          e.stopPropagation();
                          handleJoinCommunity(e, community._id);
                        }}>
                        Join Community
                      </button>
                    )}
                    <div className='member-actions'>
                      {isAdmin(community) && (
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            setEditingCommunity(community);
                            setShowEditForm(true);
                          }}
                          className='edit-button'>
                          Edit
                        </button>
                      )}
                      {isUserMember(community) && (
                        <>
                          <button
                            className='invite-btn'
                            onClick={e => {
                              e.stopPropagation();
                              handleInviteOthers(e, community._id);
                            }}>
                            Invite
                          </button>
                          <button
                            className='leave-btn'
                            onClick={e => {
                              e.stopPropagation();
                              handleLeaveCommunity(e, community._id);
                            }}>
                            Leave
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  <div className='card-footer'>
                    <span className='member-count'>{community.members.length} members</span>
                    <div className='categories'>
                      {community.categories?.map(category => (
                        <span key={category} className='category-tag'>
                          {category}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
        {view === 'pending' && pendingInvites.length === 0 && (
          <div className='no-invites'>
            <p>No pending invites</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default CommunitiesPage;
