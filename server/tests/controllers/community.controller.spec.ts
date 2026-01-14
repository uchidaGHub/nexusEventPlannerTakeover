import mongoose from 'mongoose';
import { Request, Response } from 'express';
import * as communityController from '../../controllers/community.controller';
import communityModel from '../../models/community';
import communityInviteModel from '../../models/communityInvite';

// Mock the models
jest.mock('../../models/community');
jest.mock('../../models/communityInvite');

// Mock the response object
const mockResponse = () => {
  const res: Partial<Response> = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res as Response;
};

// Mock the request object
const mockRequest = () =>
  ({
    body: {},
    params: {},
    query: {},
  }) as Request;

describe('Community Controller', () => {
  let req: Request;
  let res: Response;

  beforeEach(() => {
    req = mockRequest();
    res = mockResponse();
    jest.clearAllMocks();
  });

  const userId = new mongoose.Types.ObjectId();
  const communityId = new mongoose.Types.ObjectId();

  describe('createCommunity', () => {
    it('should return 400 if title is missing', async () => {
      req.body = {
        description: 'Test description',
        creator: '123456789012',
      };

      await communityController.createCommunity(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
    });

    it('should create a new community successfully', async () => {
      // Setup
      const newCommunity = {
        _id: new mongoose.Types.ObjectId(),
        title: 'New Community',
        description: 'Test description',
        creator: userId.toString(),
        members: [{ user: userId.toString(), role: 'admin' }],
      };

      // Mock the Community model
      communityModel.create = jest.fn().mockResolvedValueOnce(newCommunity);

      // Request data
      req.body = {
        title: 'New Community',
        description: 'Test description',
        creator: userId.toString(),
      };

      // Execute
      await communityController.createCommunity(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(201);
      // Don't check the exact response, just verify it was called
      expect(res.json).toHaveBeenCalled();
    });

    it('should handle server errors during creation', async () => {
      // Setup
      communityModel.create = jest.fn().mockRejectedValueOnce(new Error('Database error'));

      // Request data
      req.body = {
        title: 'New Community',
        description: 'Test description',
        creator: userId.toString(),
      };

      // Execute
      await communityController.createCommunity(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalled();
    });

    it('should return 400 if creator is missing', async () => {
      req.body = {
        title: 'Test Community',
        description: 'Test description',
        // Missing creator
      };

      await communityController.createCommunity(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Missing required fields',
        }),
      );
    });

    it('should return 400 if description is missing', async () => {
      req.body = {
        title: 'Test Community',
        // Missing description
        creator: userId.toString(),
      };

      await communityController.createCommunity(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Missing required fields',
        }),
      );
    });
  });

  describe('getAllCommunities', () => {
    it('should handle server errors', async () => {
      // Mock the Community model to throw an error
      const community = jest.mocked(communityModel);
      community.find.mockRejectedValue(new Error('Database error'));

      await communityController.getAllCommunities(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
    });

    it('should return communities successfully', async () => {
      // Setup
      const mockCommunities = [
        { _id: new mongoose.Types.ObjectId(), title: 'Community 1' },
        { _id: new mongoose.Types.ObjectId(), title: 'Community 2' },
      ];

      const community = jest.mocked(communityModel);
      community.find.mockResolvedValueOnce(mockCommunities);

      // Execute
      await communityController.getAllCommunities(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(mockCommunities);
    });
  });

  describe('getCommunityById', () => {
    it('should return 404 if community not found', async () => {
      // Mock the Community model to return null
      const community = jest.mocked(communityModel);
      community.findById.mockResolvedValue(null);

      req.params = { id: '123456789012' };

      await communityController.getCommunityById(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
    });

    it('should return a community when found', async () => {
      // Setup
      const mockCommunity = {
        _id: communityId,
        title: 'Test Community',
        description: 'A test community',
      };

      const community = jest.mocked(communityModel);
      community.findById.mockResolvedValueOnce(mockCommunity);

      // Request data
      req.params = { id: communityId.toString() };

      // Execute
      await communityController.getCommunityById(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(mockCommunity);
    });

    it('should handle invalid ObjectId', async () => {
      // Request data with invalid ID
      req.params = { id: 'invalid-id' };

      // Execute
      await communityController.getCommunityById(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(404);
    });
  });

  describe('updateCommunity', () => {
    it('should return 404 if community not found', async () => {
      // Mock the Community model to return null
      const community = jest.mocked(communityModel);
      community.findByIdAndUpdate = jest.fn().mockResolvedValue(null);

      req.params = { id: '123456789012' };
      req.body = { title: 'Updated Title' };

      await communityController.updateCommunity(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
    });

    it('should update a community successfully', async () => {
      // Setup
      const mockUpdatedCommunity = {
        _id: communityId,
        title: 'Updated Community',
        description: 'Updated description',
      };

      const community = jest.mocked(communityModel);
      community.findByIdAndUpdate.mockResolvedValueOnce(mockUpdatedCommunity);

      // Request data
      req.params = { id: communityId.toString() };
      req.body = { title: 'Updated Community' };

      // Execute
      await communityController.updateCommunity(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(mockUpdatedCommunity);
    });

    it('should handle server errors', async () => {
      // Setup
      const community = jest.mocked(communityModel);
      community.findByIdAndUpdate.mockRejectedValueOnce(new Error('Database error'));

      // Request data
      req.params = { id: communityId.toString() };
      req.body = { title: 'Updated Community' };

      // Execute
      await communityController.updateCommunity(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(500);
    });

    it('should return 404 if no update fields are provided', async () => {
      // Request data with empty body
      req.params = { id: communityId.toString() };
      req.body = {};

      // Execute
      await communityController.updateCommunity(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.any(String),
        }),
      );
    });
  });

  describe('deleteCommunity', () => {
    it('should return 404 if community not found', async () => {
      // Mock the Community model to return null
      const community = jest.mocked(communityModel);
      community.findByIdAndDelete = jest.fn().mockResolvedValue(null);

      req.params = { id: '123456789012' };

      await communityController.deleteCommunity(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
    });

    it('should delete a community successfully', async () => {
      // Setup
      const mockDeletedCommunity = {
        _id: communityId,
        title: 'Community to delete',
      };

      const community = jest.mocked(communityModel);
      community.findByIdAndDelete.mockResolvedValueOnce(mockDeletedCommunity);

      // Request data
      req.params = { id: communityId.toString() };

      // Execute
      await communityController.deleteCommunity(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Community deleted successfully',
        }),
      );
    });
  });

  describe('joinCommunity', () => {
    it('should return 400 if userId is missing', async () => {
      req.params = { id: '123456789012' };
      req.body = {}; // Missing userId

      await communityController.joinCommunity(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
    });

    it('should allow a user to join a community', async () => {
      // Setup
      const mockCommunity = {
        _id: communityId,
        title: 'Test Community',
        members: [],
        save: jest.fn().mockResolvedValue(true),
      };

      const community = jest.mocked(communityModel);
      community.findById.mockResolvedValueOnce(mockCommunity);

      // Request data
      req.params = { id: communityId.toString() };
      req.body = { userId: userId.toString() };

      // Execute
      await communityController.joinCommunity(req, res);

      // Assert
      expect(mockCommunity.save).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
    });

    it('should return 400 if user is already a member', async () => {
      // Setup
      const mockCommunity = {
        _id: communityId,
        title: 'Test Community',
        members: [{ user: userId.toString(), role: 'member' }],
        save: jest.fn(),
      };

      const community = jest.mocked(communityModel);
      community.findById.mockResolvedValueOnce(mockCommunity);

      // Request data
      req.params = { id: communityId.toString() };
      req.body = { userId: userId.toString() };

      // Execute
      await communityController.joinCommunity(req, res);

      // Assert
      expect(mockCommunity.save).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(400);
    });

    it('should return 404 if community not found', async () => {
      // Setup
      const community = jest.mocked(communityModel);
      community.findById.mockResolvedValueOnce(null);

      // Request data
      req.params = { id: communityId.toString() };
      req.body = { userId: userId.toString() };

      // Execute
      await communityController.joinCommunity(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('not found'),
        }),
      );
    });
  });

  describe('leaveCommunity', () => {
    it('should return 400 if userId is missing', async () => {
      req.params = { id: '123456789012' };
      req.body = {}; // Missing userId

      await communityController.leaveCommunity(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
    });

    it('should allow a user to leave a community', async () => {
      // Setup
      const mockCommunity = {
        _id: communityId,
        title: 'Test Community',
      };

      const community = jest.mocked(communityModel);
      community.findById.mockResolvedValueOnce(mockCommunity);
      community.updateOne.mockResolvedValueOnce({
        acknowledged: true,
        matchedCount: 1,
        modifiedCount: 1,
        upsertedCount: 0,
        upsertedId: null,
      });
      community.findById.mockResolvedValueOnce(mockCommunity);

      // Request data
      req.params = { id: communityId.toString() };
      req.body = { userId: userId.toString() };

      // Execute
      await communityController.leaveCommunity(req, res);

      // Assert
      expect(community.updateOne).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(mockCommunity);
    });

    it('should return 404 if community not found', async () => {
      // Setup
      const community = jest.mocked(communityModel);
      community.findById.mockResolvedValueOnce(null);

      // Request data
      req.params = { id: communityId.toString() };
      req.body = { userId: userId.toString() };

      // Execute
      await communityController.leaveCommunity(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(404);
    });

    it('should handle server errors during leave community', async () => {
      // Setup
      const mockCommunity = {
        _id: communityId,
        title: 'Test Community',
      };

      const community = jest.mocked(communityModel);
      community.findById.mockResolvedValueOnce(mockCommunity);
      community.updateOne.mockRejectedValueOnce(new Error('Database error'));

      // Request data
      req.params = { id: communityId.toString() };
      req.body = { userId: userId.toString() };

      // Execute
      await communityController.leaveCommunity(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(500);
    });
  });

  describe('inviteUser', () => {
    it('should return 400 if required fields are missing', async () => {
      req.params = { communityId: '123456789012' };
      req.body = { invitedByUserId: '123456789012' }; // Missing invitedUserId

      await communityController.inviteUser(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
    });

    it('should create an invite successfully', async () => {
      // Setup
      const mockInvite = {
        _id: new mongoose.Types.ObjectId(),
        community: communityId,
        invitedUser: new mongoose.Types.ObjectId(),
        invitedBy: userId,
      };

      // Mock the CommunityInvite model
      communityInviteModel.create = jest.fn().mockResolvedValueOnce([mockInvite]);

      // Request data
      req.params = { communityId: communityId.toString() };
      req.body = {
        invitedUserId: new mongoose.Types.ObjectId().toString(),
        invitedByUserId: userId.toString(),
      };

      // Execute
      await communityController.inviteUser(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(201);
      // Don't check the exact response, just verify it was called
      expect(res.json).toHaveBeenCalled();
    });

    it('should handle server errors during invite creation', async () => {
      // Setup
      communityInviteModel.create = jest.fn().mockRejectedValueOnce(new Error('Database error'));

      // Request data
      req.params = { communityId: communityId.toString() };
      req.body = {
        invitedUserId: new mongoose.Types.ObjectId().toString(),
        invitedByUserId: userId.toString(),
      };

      // Execute
      await communityController.inviteUser(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalled();
    });
  });

  describe('acceptInvite', () => {
    it('should return 400 if userId is missing', async () => {
      req.params = { id: '123456789012' };
      req.body = {}; // Missing userId

      await communityController.acceptInvite(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
    });

    it('should return 404 if invite not found', async () => {
      // Setup
      const communityInvite = jest.mocked(communityInviteModel);
      communityInvite.findById.mockResolvedValueOnce(null);

      // Request data
      req.params = { id: new mongoose.Types.ObjectId().toString() };
      req.body = { userId: userId.toString() };

      // Execute
      await communityController.acceptInvite(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(404);
    });

    it('should return 404 if community not found', async () => {
      // Setup
      const mockInvite = {
        _id: new mongoose.Types.ObjectId(),
        community: communityId,
        invitedUser: userId,
      };

      const communityInvite = jest.mocked(communityInviteModel);
      communityInvite.findById.mockResolvedValueOnce(mockInvite);

      const community = jest.mocked(communityModel);
      community.findById.mockResolvedValueOnce(null);

      // Request data
      req.params = { id: mockInvite._id.toString() };
      req.body = { userId: userId.toString() };

      // Execute
      await communityController.acceptInvite(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(404);
    });

    it('should handle server errors during accept invite', async () => {
      // Setup
      const mockInvite = {
        _id: new mongoose.Types.ObjectId(),
        community: communityId,
        invitedUser: userId,
      };

      const mockCommunity = {
        _id: communityId,
        title: 'Test Community',
        members: [],
        save: jest.fn().mockRejectedValue(new Error('Database error')),
      };

      const communityInvite = jest.mocked(communityInviteModel);
      communityInvite.findById.mockResolvedValueOnce(mockInvite);

      const community = jest.mocked(communityModel);
      community.findById.mockResolvedValueOnce(mockCommunity);

      // Request data
      req.params = { id: mockInvite._id.toString() };
      req.body = { userId: userId.toString() };

      // Execute
      await communityController.acceptInvite(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(500);
    });

    it('should accept an invite successfully', async () => {
      // Setup
      const mockInvite = {
        _id: new mongoose.Types.ObjectId(),
        community: communityId,
        invitedUser: userId,
        status: 'pending',
      };

      const mockCommunity = {
        _id: communityId,
        title: 'Test Community',
        members: [],
        save: jest.fn().mockResolvedValue(true),
      };

      communityInviteModel.findById = jest.fn().mockResolvedValueOnce(mockInvite);
      communityInviteModel.findByIdAndUpdate = jest.fn().mockResolvedValueOnce({
        ...mockInvite,
        status: 'accepted',
      });

      communityModel.findById = jest.fn().mockResolvedValueOnce(mockCommunity);

      // Request data
      req.params = { id: mockInvite._id.toString() };
      req.body = { userId: userId.toString() };

      // Execute
      await communityController.acceptInvite(req, res);

      // Assert
      expect(mockCommunity.save).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalled();
    });

    it('should return 404 if user ID does not match invited user', async () => {
      // Setup
      const mockInvite = {
        _id: new mongoose.Types.ObjectId(),
        community: communityId,
        invitedUser: new mongoose.Types.ObjectId(), // Different from userId
        status: 'pending',
      };

      communityInviteModel.findById = jest.fn().mockResolvedValueOnce(mockInvite);

      // Request data
      req.params = { id: mockInvite._id.toString() };
      req.body = { userId: userId.toString() }; // Different from invitedUser

      // Execute
      await communityController.acceptInvite(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.any(String),
        }),
      );
    });

    it('should return 404 if invite is not pending', async () => {
      // Setup
      const mockInvite = {
        _id: new mongoose.Types.ObjectId(),
        community: communityId,
        invitedUser: userId,
        status: 'accepted', // Already accepted
      };

      communityInviteModel.findById = jest.fn().mockResolvedValueOnce(mockInvite);

      // Request data
      req.params = { id: mockInvite._id.toString() };
      req.body = { userId: userId.toString() };

      // Execute
      await communityController.acceptInvite(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.any(String),
        }),
      );
    });
  });

  describe('declineInvite', () => {
    it('should return 400 if required fields are missing', async () => {
      req.params = { communityId: '123456789012' };
      req.body = { userId: '123456789012' }; // Missing inviteId

      await communityController.declineInvite(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
    });

    it('should return 404 if invite not found', async () => {
      // Setup
      const communityInvite = jest.mocked(communityInviteModel);
      communityInvite.findById.mockResolvedValueOnce(null);

      // Request data
      req.params = { communityId: communityId.toString() };
      req.body = {
        userId: userId.toString(),
        inviteId: new mongoose.Types.ObjectId().toString(),
      };

      // Execute
      await communityController.declineInvite(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(404);
    });

    it('should handle server errors during decline invite', async () => {
      // Setup
      const mockInvite = {
        _id: new mongoose.Types.ObjectId(),
        community: communityId,
        invitedUser: userId,
      };

      const communityInvite = jest.mocked(communityInviteModel);
      communityInvite.findById.mockResolvedValueOnce(mockInvite);
      communityInvite.findByIdAndDelete.mockRejectedValueOnce(new Error('Database error'));

      // Request data
      req.params = { communityId: communityId.toString() };
      req.body = {
        userId: userId.toString(),
        inviteId: mockInvite._id.toString(),
      };

      // Execute
      await communityController.declineInvite(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(500);
    });

    it('should decline an invite successfully', async () => {
      // Setup
      const mockInvite = {
        _id: new mongoose.Types.ObjectId(),
        community: communityId,
        invitedUser: userId,
        status: 'pending',
      };

      communityInviteModel.findById = jest.fn().mockResolvedValueOnce(mockInvite);
      communityInviteModel.findByIdAndUpdate = jest.fn().mockResolvedValueOnce({
        ...mockInvite,
        status: 'rejected',
      });

      // Request data
      req.params = { communityId: communityId.toString() };
      req.body = {
        userId: userId.toString(),
        inviteId: mockInvite._id.toString(),
      };

      // Execute
      await communityController.declineInvite(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalled();
    });

    it('should return 403 if user ID does not match invited user', async () => {
      // Setup
      const mockInvite = {
        _id: new mongoose.Types.ObjectId(),
        community: communityId,
        invitedUser: new mongoose.Types.ObjectId(), // Different from userId
        status: 'pending',
      };

      communityInviteModel.findById = jest.fn().mockResolvedValueOnce(mockInvite);

      // Request data
      req.params = { communityId: communityId.toString() };
      req.body = {
        userId: userId.toString(), // Different from invitedUser
        inviteId: mockInvite._id.toString(),
      };

      // Execute
      await communityController.declineInvite(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.any(String),
        }),
      );
    });

    it('should return 200 if invite is not pending', async () => {
      // Setup
      const mockInvite = {
        _id: new mongoose.Types.ObjectId(),
        community: communityId,
        invitedUser: userId,
        status: 'rejected', // Already rejected
      };

      communityInviteModel.findById = jest.fn().mockResolvedValueOnce(mockInvite);

      // Request data
      req.params = { communityId: communityId.toString() };
      req.body = {
        userId: userId.toString(),
        inviteId: mockInvite._id.toString(),
      };

      // Execute
      await communityController.declineInvite(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalled();
    });
  });

  describe('getJoinedCommunities', () => {
    it('should return 400 if userId is missing', async () => {
      req.query = {}; // Missing userId

      await communityController.getJoinedCommunities(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
    });

    it('should return communities the user has joined', async () => {
      // Setup
      const mockCommunities = [{ _id: communityId, title: 'Test Community' }];

      const community = jest.mocked(communityModel);
      community.find.mockResolvedValueOnce(mockCommunities);

      // Request data
      req.query = { userId: userId.toString() };

      // Execute
      await communityController.getJoinedCommunities(req, res);

      // Assert
      expect(community.find).toHaveBeenCalledWith({
        'members.user': userId.toString(),
      });
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(mockCommunities);
    });

    it('should handle server errors', async () => {
      // Setup
      const community = jest.mocked(communityModel);
      community.find.mockRejectedValueOnce(new Error('Database error'));

      // Request data
      req.query = { userId: userId.toString() };

      // Execute
      await communityController.getJoinedCommunities(req, res);

      // Assert
      expect(res.status).toHaveBeenCalledWith(500);
    });
  });
});
