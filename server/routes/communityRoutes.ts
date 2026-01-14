/* eslint-disable consistent-return */
import express from 'express';
import { Session } from 'express-session';
import { community as Community } from '../models/community';
import * as communityController from '../controllers/community.controller';
import CommunityInvite from '../models/communityInvite';

const router = express.Router();

// At the top of your file, add this interface
interface CustomSession extends Session {
  user?: { _id: string };
}

// Get all communities
router.get('/', communityController.getAllCommunities);

// Join community
router.post('/:id/join', async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.body.userId || (req.session as CustomSession)?.user?._id;

    if (!userId) {
      return res.status(400).json({ message: 'User ID is required' });
    }

    const communityDoc = await Community.findById(id);
    if (!communityDoc) {
      return res.status(404).json({ message: 'Community not found' });
    }

    // Add user to members if not already a member
    const isMember = communityDoc.members.some(
      member => member.user.toString() === userId.toString(),
    );

    if (!isMember) {
      communityDoc.members.push({
        user: userId,
        role: 'member',
        joinedAt: new Date(),
      });
      await communityDoc.save();
    }

    return res.status(200).json({ message: 'Successfully joined community' });
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
});

// Invite route
router.post('/:communityId/invite', communityController.inviteUser);

// Accept invite endpoint
router.post('/invites/:inviteId/accept', communityController.acceptInvite);

// Add decline invite route
router.post('/:communityId/decline-invite', communityController.declineInvite);

// Update the create route
router.post('/create', communityController.createCommunity);

// Get joined communities for current user
router.get('/joined', communityController.getJoinedCommunities);

// Route to promote a member to admin
router.post('/:id/promote', async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.body;

    // Find the community and update the member's role directly
    const result = await Community.findOneAndUpdate(
      {
        '_id': id,
        'members.user': userId,
      },
      {
        $set: { 'members.$.role': 'admin' },
      },
      { new: true },
    ).populate('members.user', 'username');

    if (!result) {
      return res.status(404).json({ message: 'Community or member not found' });
    }

    // Find the updated member to return in response
    const updatedMember = result.members.find(
      member => member.user._id.toString() === userId || member.user.toString() === userId,
    );

    return res.status(200).json({
      message: 'Member promoted to admin successfully',
      member: updatedMember,
    });
  } catch (error: Error | unknown) {
    return res.status(500).json({
      message: 'Server error',
      error: error instanceof Error ? error.message : String(error),
    });
  }
});

// Route to demote an admin to member
router.post('/:id/demote', async (req, res) => {
  try {
    const { id } = req.params;
    const { userId } = req.body;

    // Accept userId from either session or request body
    const adminId = req.body.adminId || (req.session as CustomSession)?.user?._id;

    if (!adminId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const communityDoc = await Community.findById(id);
    if (!communityDoc) {
      return res.status(404).json({ message: 'Community not found' });
    }

    // Only the creator can demote admins
    if (communityDoc.creator.toString() !== adminId.toString()) {
      return res.status(403).json({
        message: 'Only the community creator can demote admins',
        creatorId: communityDoc.creator.toString(),
        requesterId: adminId.toString(),
      });
    }

    // Cannot demote the creator
    if (userId === communityDoc.creator.toString()) {
      return res.status(400).json({ message: 'Cannot demote the community creator' });
    }

    // Find the admin to demote
    const memberIndex = communityDoc.members.findIndex(
      member =>
        member.user.toString() === userId ||
        (member.user._id && member.user._id.toString() === userId),
    );

    if (memberIndex === -1) {
      return res.status(404).json({ message: 'User is not a member of this community' });
    }

    // Update the admin's role to member
    communityDoc.members[memberIndex].role = 'member';

    // Save the updated community
    await communityDoc.save();

    return res.status(200).json({
      message: 'Admin demoted to member successfully',
      updatedMember: communityDoc.members[memberIndex],
    });
  } catch (error: Error | unknown) {
    return res.status(500).json({
      message: 'Server error',
      error: error instanceof Error ? error.message : String(error),
    });
  }
});

// Update the GET route for a single community
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Don't require authentication for viewing communities
    const community = await Community.findById(id)
      .populate('creator', 'username')
      .populate('members.user', 'username');

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    return res.status(200).json(community);
  } catch (error: Error | unknown) {
    return res.status(500).json({
      message: 'Server error',
      error: error instanceof Error ? error.message : String(error),
    });
  }
});

// Get pending invites for current user
router.get('/invites/pending', async (req, res) => {
  try {
    const userId = (req.session as CustomSession)?.user?._id;
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized - Please log in' });
    }

    const pendingInvites = await CommunityInvite.find({
      recipient: userId,
      status: 'pending',
    }).populate('community', 'title');

    return res.status(200).json(pendingInvites);
  } catch (error) {
    return res.status(500).json({ message: 'Server error' });
  }
});

export default router;
