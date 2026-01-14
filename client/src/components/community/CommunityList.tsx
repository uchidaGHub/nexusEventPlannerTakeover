import React, { useEffect, useState } from 'react';
import { getAllCommunities, joinCommunity } from '../../services/communityService';
import { Community } from '../../types/community.types';
import { useAuth } from '../../contexts/AuthContext'; // Assuming you have this

const CommunityList: React.FC = () => {
  const [communities, setCommunities] = useState<Community[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user: currentUser } = useAuth();

  useEffect(() => {
    const fetchCommunities = async () => {
      try {
        const data = await getAllCommunities();
        setCommunities(data);
      } catch (err) {
        setError('Failed to load communities');
      } finally {
        setLoading(false);
      }
    };

    fetchCommunities();
  }, []);

  const handleJoin = async (communityId: string) => {
    try {
      if (!currentUser) {
        setError('You must be logged in to join a community');
        return;
      }

      const updatedCommunity = await joinCommunity(communityId, currentUser._id);
      setCommunities(prevCommunities =>
        prevCommunities.map(c => (c._id === updatedCommunity._id ? updatedCommunity : c)),
      );
    } catch (err) {
      setError('Failed to join community');
    }
  };

  if (loading) return <div>Loading communities...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div className='community-list'>
      <h2>Communities</h2>
      {communities.length === 0 ? (
        <p>No communities found.</p>
      ) : (
        <ul>
          {communities.map(community => (
            <li key={community._id} className='community-item'>
              <h3>{community.title}</h3>
              <p>{community.description}</p>
              <div className='community-meta'>
                <span>Members: {community.members.length}</span>
                <span>Categories: {community.categories.join(', ')}</span>
              </div>
              <button
                onClick={() => handleJoin(community._id)}
                disabled={community.members.some(m =>
                  typeof m.user === 'string'
                    ? m.user === (currentUser?._id || '')
                    : m.user._id === (currentUser?._id || ''),
                )}>
                {community.members.some(m =>
                  typeof m.user === 'string'
                    ? m.user === (currentUser?._id || '')
                    : m.user._id === (currentUser?._id || ''),
                )
                  ? 'Joined'
                  : 'Join'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default CommunityList;
