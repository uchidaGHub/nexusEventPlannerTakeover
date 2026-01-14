import mongoose from 'mongoose';
import CommunityModel from '../models/community';
import CommunityInvite from '../models/communityInvite';

interface CommunityMember {
  user: mongoose.Types.ObjectId | string;
  role: string;
  joinedAt: Date;
}

export const createCommunity = async (communityData: unknown) => {
  try {
    const community = new CommunityModel(communityData);
    await community.save();
    return community;
  } catch (error) {
    return { error: 'Failed to create community' };
  }
};

export const getCommunities = async (query: unknown) => {
  try {
    const queryParams = query as { view?: string; userId?: string };
    const { view, userId } = queryParams;
    let filter = {};

    if (view === 'joined' && userId) {
      filter = { 'members.user': userId };
    } else if (view === 'created' && userId) {
      filter = { creator: userId };
    }

    const communities = await CommunityModel.find(filter);
    return communities;
  } catch (error) {
    return { error: 'Failed to fetch communities' };
  }
};

export const getCommunityById = async (id: string) => {
  try {
    const community = await CommunityModel.findById(id);
    return community;
  } catch (error) {
    return { error: 'Failed to fetch community' };
  }
};

export const updateCommunity = async (id: string, updateData: unknown) => {
  try {
    const community = await CommunityModel.findByIdAndUpdate(
      id,
      { $set: updateData as mongoose.UpdateQuery<typeof CommunityModel> },
      { new: true },
    );
    return community;
  } catch (error) {
    return { error: 'Failed to update community' };
  }
};

export const deleteCommunity = async (id: string) => {
  try {
    await CommunityModel.findByIdAndDelete(id);
    return { success: true };
  } catch (error) {
    return { error: 'Failed to delete community' };
  }
};

export const joinCommunity = async (communityId: string, userId: string) => {
  try {
    const community = await CommunityModel.findById(communityId);

    if (!community) {
      return { error: 'Community not found' };
    }

    // Check if user is already a member
    const isMember = community.members.some(
      (member: CommunityMember) => member.user.toString() === userId,
    );

    if (isMember) {
      return { error: 'User is already a member of this community' };
    }

    // Add user to members
    community.members.push({
      user: userId,
      role: 'member',
      joinedAt: new Date(),
    });

    await community.save();
    return community;
  } catch (error) {
    return { error: 'Failed to join community' };
  }
};

export const leaveCommunity = async (communityId: string, userId: string) => {
  try {
    const community = await CommunityModel.findById(communityId);

    if (!community) {
      return { error: 'Community not found' };
    }

    // Remove user from members
    community.members.pull({ user: userId });

    await community.save();
    return community;
  } catch (error) {
    return { error: 'Failed to leave community' };
  }
};

export const inviteUserToCommunity = async (
  communityId: string,
  invitedUserId: string,
  invitedByUserId: string,
) => {
  try {
    // Check if community exists
    const community = await CommunityModel.findById(communityId);
    if (!community) {
      return { error: 'Community not found' };
    }

    // Check if user is already a member
    const isMember = community.members.some(
      (member: CommunityMember) => member.user.toString() === invitedUserId,
    );

    if (isMember) {
      return { error: 'User is already a member of this community' };
    }

    // Check if invite already exists
    const existingInvite = await CommunityInvite.findOne({
      community: communityId,
      invitedUser: invitedUserId,
    });

    if (existingInvite) {
      return { error: 'Invite already sent to this user' };
    }

    // Create new invite
    const invite = new CommunityInvite({
      community: communityId,
      invitedUser: invitedUserId,
      invitedBy: invitedByUserId,
    });

    await invite.save();
    return invite;
  } catch (error) {
    return { error: 'Failed to create invite' };
  }
};

export const acceptInvite = async (inviteId: string, userId: string) => {
  try {
    // Find the invite
    const invite = await CommunityInvite.findById(inviteId);

    if (!invite) {
      return { error: 'Invite not found' };
    }

    // Check if the invite is for this user
    if (invite.invitedUser.toString() !== userId) {
      return { error: 'This invite is not for you' };
    }

    // Add user to community
    const community = await CommunityModel.findById(invite.community);

    if (!community) {
      return { error: 'Community not found' };
    }

    // Add user to members
    community.members.push({
      user: userId,
      role: 'member',
      joinedAt: new Date(),
    });

    await community.save();

    // Delete the invite
    await CommunityInvite.findByIdAndDelete(inviteId);

    return community;
  } catch (error) {
    return { error: 'Failed to accept invite' };
  }
};
