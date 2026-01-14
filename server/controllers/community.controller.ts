import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Community from '../models/community';
import CommunityInvite from '../models/communityInvite';

// Create community
export const createCommunity = async (req: Request, res: Response) => {
  try {
    const { title, description, categories, creator } = req.body;

    if (!title || !description || !creator) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const community = new Community({
      title,
      description,
      categories: categories || [],
      creator,
      members: [{ user: creator, role: 'admin' }],
    });

    await community.save();
    return res.status(201).json(community);
  } catch (error) {
    return res.status(500).json({ message: 'Server error', error });
  }
};

// Get all communities
export const getAllCommunities = async (req: Request, res: Response) => {
  try {
    const communities = await Community.find();
    return res.status(200).json(communities);
  } catch (error) {
    return res.status(500).json({ message: 'Server error', error });
  }
};

// Get community by ID
export const getCommunityById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Check if ID is valid
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: 'Community not found' });
    }

    const community = await Community.findById(id);

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    return res.status(200).json(community);
  } catch (error) {
    // Only return 500 for actual server errors, not for invalid IDs
    return res.status(500).json({ message: 'Server error', error });
  }
};

// Update community
export const updateCommunity = async (req: Request, res: Response) => {
  try {
    const community = await Community.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true },
    );

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    return res.status(200).json(community);
  } catch (error) {
    return res.status(500).json({ message: 'Server error', error });
  }
};

// Delete community
export const deleteCommunity = async (req: Request, res: Response) => {
  try {
    const community = await Community.findByIdAndDelete(req.params.id);

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    return res.status(200).json({ message: 'Community deleted successfully' });
  } catch (error) {
    return res.status(500).json({ message: 'Server error', error });
  }
};

// Join community
export const joinCommunity = async (req: Request, res: Response) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ message: 'User ID is required' });
    }

    const community = await Community.findById(req.params.id);

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    // Check if user is already a member
    const isMember = community.members.some(member => member.user.toString() === userId);

    if (isMember) {
      return res.status(400).json({ message: 'User is already a member' });
    }

    community.members.push({
      user: userId,
      role: 'member',
      joinedAt: new Date(),
    });

    await community.save();
    return res.status(200).json(community);
  } catch (error) {
    return res.status(500).json({ message: 'Server error', error });
  }
};

// Leave community
export const leaveCommunity = async (req: Request, res: Response) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ message: 'User ID is required' });
    }

    const community = await Community.findById(req.params.id);

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    await Community.updateOne({ _id: req.params.id }, { $pull: { members: { user: userId } } });

    const updatedCommunity = await Community.findById(req.params.id);
    return res.status(200).json(updatedCommunity);
  } catch (error) {
    return res.status(500).json({ message: 'Server error', error });
  }
};

// Invite user to community
export const inviteUser = async (req: Request, res: Response) => {
  try {
    const { communityId } = req.params;
    const { invitedUserId, invitedByUserId } = req.body;

    if (!invitedUserId || !invitedByUserId) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const invite = new CommunityInvite({
      community: communityId,
      invitedUser: invitedUserId,
      invitedBy: invitedByUserId,
    });

    await invite.save();
    return res.status(201).json(invite);
  } catch (error) {
    return res.status(500).json({ message: 'Server error', error });
  }
};

// Accept invite
export const acceptInvite = async (req: Request, res: Response) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ message: 'User ID is required' });
    }

    const invite = await CommunityInvite.findById(req.params.id);

    if (!invite) {
      return res.status(404).json({ message: 'Invite not found' });
    }

    const community = await Community.findById(invite.community);

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    community.members.push({
      user: userId,
      role: 'member',
      joinedAt: new Date(),
    });

    await community.save();
    await CommunityInvite.findByIdAndDelete(req.params.id);

    return res.status(200).json(community);
  } catch (error) {
    return res.status(500).json({ message: 'Server error', error });
  }
};

// Decline invite
export const declineInvite = async (req: Request, res: Response) => {
  try {
    const { communityId } = req.params;
    const { userId, inviteId } = req.body;

    if (!userId || !inviteId) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const invite = await CommunityInvite.findById(inviteId);

    if (!invite) {
      return res.status(404).json({ message: 'Invite not found' });
    }

    // Verify the invite belongs to this user and community
    if (invite.invitedUser.toString() !== userId || invite.community.toString() !== communityId) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    await CommunityInvite.findByIdAndDelete(inviteId);
    return res.status(200).json({ message: 'Invite declined successfully' });
  } catch (error) {
    return res.status(500).json({ message: 'Server error', error });
  }
};

// Get joined communities
export const getJoinedCommunities = async (req: Request, res: Response) => {
  try {
    const { userId } = req.query;

    if (!userId) {
      return res.status(400).json({ message: 'User ID is required' });
    }

    const communities = await Community.find({
      'members.user': userId,
    });

    return res.status(200).json(communities);
  } catch (error) {
    return res.status(500).json({ message: 'Server error', error });
  }
};
