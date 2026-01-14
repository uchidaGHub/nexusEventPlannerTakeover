import axios from 'axios';

const API_BASE_URL = `${process.env.REACT_APP_SERVER_URL}/api`; // Hardcode the URL for now
const API_URL = `${API_BASE_URL}/communities`;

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

/**
 * Get a community by its ID
 */
export const getCommunityById = async (communityId: string): Promise<Community> => {
  try {
    const response = await axios.get(`${API_URL}/${communityId}`);
    return response.data;
  } catch (error) {
    throw new Error('Failed to fetch community');
  }
};

/**
 * Join a community
 */
export const joinCommunity = async (communityId: string, userId: string) => {
  const response = await axios.post(`${API_URL}/${communityId}/join`, { userId });
  return response.data;
};

/**
 * Leave a community
 */
export const leaveCommunity = async (communityId: string): Promise<Community> => {
  try {
    const response = await axios.post(`${API_URL}/${communityId}/leave`);
    return response.data;
  } catch (error) {
    throw new Error('Failed to leave community');
  }
};

/**
 * Get user's communities
 */
export const getUserCommunities = async (userId: string) => {
  try {
    // Get all communities
    const response = await fetch(`${process.env.REACT_APP_SERVER_URL}/api/communities`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch communities: ${response.status}`);
    }

    const allCommunities = await response.json();
    // Filter communities where the user is a member
    const userCommunities = allCommunities.filter((community: Community) => {
      // Check if the community has members array
      if (!community.members || !Array.isArray(community.members)) {
        return false;
      }

      // Log the members array for debugging
      // Check if user is in the members array
      const isUserMember = community.members.some(member => {
        if (typeof member.user === 'string') {
          const result = member.user === userId;
          return result;
        }
        if (member.user && typeof member.user === 'object') {
          const result = member.user._id === userId;
          return result;
        }
        return false;
      });

      return isUserMember;
    });

    return userCommunities;
  } catch (error) {
    return [];
  }
};

/**
 * Get all communities
 */
export const getAllCommunities = async () => {
  const response = await axios.get(API_URL);
  return response.data;
};

/**
 * Invite a user to a community
 */
export const inviteUser = async (communityId: string, username: string) => {
  const response = await axios.post(`${API_URL}/${communityId}/invite`, { username });
  return response.data;
};

/**
 * Accept an invite
 */
export const acceptInvite = async (inviteId: string) => {
  const response = await axios.post(`${API_URL}/invites/${inviteId}/accept`);
  return response.data;
};

/**
 * Decline an invite
 */
export const declineInvite = async (communityId: string, userId: string) => {
  const response = await axios.post(`${API_URL}/${communityId}/decline-invite`, { userId });
  return response.data;
};

/**
 * Create a new community
 */
export const createCommunity = async (communityData: {
  title: string;
  description: string;
  categories: string[];
  keywords: string[];
  creatorId: string;
}) => {
  const response = await axios.post(`${API_URL}/create`, communityData);
  return response.data;
};

/**
 * Get communities the user has joined
 */
export const getJoinedCommunities = async (userId: string) => {
  const response = await axios.get(`${API_URL}/joined`, { params: { userId } });
  return response.data;
};
