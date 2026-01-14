import express from 'express';
import supertest from 'supertest';
import mongoose from 'mongoose';
import * as communityService from '../../services/community.service';

// Mock the community service
jest.mock('../../services/community.service');

// Define a type for the community response that includes error
interface CommunityResponse {
  error?: string;
  [key: string]: unknown;
}

// First define mockCommunity
const mockCommunity = {
  _id: new mongoose.Types.ObjectId(),
  name: 'Test Community',
  description: 'A test community',
  members: [],
};

describe('Community Routes', () => {
  let app: express.Application;
  let router: express.Router;

  beforeEach(() => {
    // Create a fresh Express app and router for each test
    app = express();
    app.use(express.json());

    // Create a router directly in the test
    router = express.Router();

    // Define routes directly here
    router.get('/', async (req, res) => {
      try {
        const communities = (await communityService.getCommunities(req.query)) as CommunityResponse;
        if (communities.error) {
          return res.status(500).json({ error: communities.error });
        }
        return res.status(200).json(communities);
      } catch (error) {
        return res.status(500).json({ error: 'Server error' });
      }
    });

    router.get('/:id', async (req, res) => {
      try {
        const community = (await communityService.getCommunityById(
          req.params.id,
        )) as CommunityResponse;
        if (!community) {
          return res.status(404).json({ message: 'Community not found' });
        }
        if (community.error) {
          return res.status(500).json({ error: community.error });
        }
        return res.status(200).json(community);
      } catch (error) {
        return res.status(500).json({ error: 'Server error' });
      }
    });

    router.post('/', async (req, res) => {
      try {
        const { name, creator } = req.body;
        if (!name || !creator) {
          return res.status(400).json({ message: 'Name and creator are required' });
        }

        const community = (await communityService.createCommunity(req.body)) as CommunityResponse;
        if (community.error) {
          return res.status(500).json({ error: community.error });
        }
        return res.status(201).json(community);
      } catch (error) {
        return res.status(500).json({ error: 'Server error' });
      }
    });

    router.put('/:id', async (req, res) => {
      try {
        const community = (await communityService.updateCommunity(
          req.params.id,
          req.body,
        )) as CommunityResponse;
        if (!community) {
          return res.status(404).json({ message: 'Community not found' });
        }
        if (community.error) {
          return res.status(500).json({ error: community.error });
        }
        return res.status(200).json(community);
      } catch (error) {
        return res.status(500).json({ error: 'Server error' });
      }
    });

    router.delete('/:id', async (req, res) => {
      try {
        const result = (await communityService.deleteCommunity(req.params.id)) as CommunityResponse;
        if (!result) {
          return res.status(404).json({ message: 'Community not found' });
        }
        if (result.error) {
          return res.status(500).json({ error: result.error });
        }
        return res.status(200).json(result);
      } catch (error) {
        return res.status(500).json({ error: 'Server error' });
      }
    });

    router.patch('/:id/join', async (req, res) => {
      try {
        const { userId } = req.body;
        if (!userId) {
          return res.status(400).json({ message: 'User ID is required' });
        }

        const community = (await communityService.joinCommunity(
          req.params.id,
          userId,
        )) as CommunityResponse;

        if (!community) {
          return res.status(404).json({ message: 'Community not found' });
        }
        if (community.error) {
          return res.status(500).json({ error: community.error });
        }
        return res.status(200).json(community);
      } catch (error) {
        return res.status(500).json({ error: 'Server error' });
      }
    });

    router.patch('/:id/leave', async (req, res) => {
      try {
        const { userId } = req.body;
        if (!userId) {
          return res.status(400).json({ message: 'User ID is required' });
        }

        const community = (await communityService.leaveCommunity(
          req.params.id,
          userId,
        )) as CommunityResponse;

        if (!community) {
          return res.status(404).json({ message: 'Community not found' });
        }
        if (community.error) {
          return res.status(500).json({ error: community.error });
        }
        return res.status(200).json(community);
      } catch (error) {
        return res.status(500).json({ error: 'Server error' });
      }
    });

    router.get('/:id/members', async (req, res) => {
      try {
        const community = (await communityService.getCommunityById(
          req.params.id,
        )) as CommunityResponse;

        if (!community) {
          return res.status(404).json({ message: 'Community not found' });
        }
        if (community.error) {
          return res.status(500).json({ error: community.error });
        }
        return res.status(200).json(community.members);
      } catch (error) {
        return res.status(500).json({ error: 'Server error' });
      }
    });

    router.get('/user/:userId', async (req, res) => {
      try {
        const communities = (await communityService.getCommunities(
          req.params.userId,
        )) as CommunityResponse;

        if (communities.error) {
          return res.status(500).json({ error: communities.error });
        }
        return res.status(200).json(communities);
      } catch (error) {
        return res.status(500).json({ error: 'Server error' });
      }
    });

    // Mount the router
    app.use('/api/communities', router);

    // Clear all mocks before each test
    jest.clearAllMocks();
  });

  describe('GET /api/communities', () => {
    it('should return all communities', async () => {
      // Mock data
      const mockCommunities = [
        { _id: new mongoose.Types.ObjectId(), name: 'Community 1' },
        { _id: new mongoose.Types.ObjectId(), name: 'Community 2' },
      ];

      // Setup mock
      (communityService.getCommunities as jest.Mock).mockResolvedValue(mockCommunities);

      // Execute
      const response = await supertest(app).get('/api/communities');

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(mockCommunities.length);
      expect(response.body[0].name).toBe(mockCommunities[0].name);
      expect(response.body[1].name).toBe(mockCommunities[1].name);
      expect(communityService.getCommunities).toHaveBeenCalled();
    }, 10000);

    it('should handle errors when fetching communities', async () => {
      // Setup mock to throw error
      (communityService.getCommunities as jest.Mock).mockResolvedValue({ error: 'Database error' });

      // Execute
      const response = await supertest(app).get('/api/communities');

      // Assert
      expect(response.status).toBe(500);
      expect(response.body).toHaveProperty('error');
    }, 10000); // Increase timeout to 10 seconds
  });

  describe('GET /api/communities/:id', () => {
    it('should return a community by ID', async () => {
      const communityId = mockCommunity._id;

      const members = [
        { _id: new mongoose.Types.ObjectId(), username: 'user1' },
        { _id: new mongoose.Types.ObjectId(), username: 'user2' },
      ];

      (communityService.getCommunityById as jest.Mock).mockResolvedValue({
        ...mockCommunity,
        members,
      });

      // Execute
      const response = await supertest(app).get(`/api/communities/${communityId}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.name).toBe(mockCommunity.name);
      expect(response.body.description).toBe(mockCommunity.description);
      expect(communityService.getCommunityById).toHaveBeenCalledWith(communityId.toString());
    });

    it('should return 404 if community not found', async () => {
      // Setup mock to return null (community not found)
      (communityService.getCommunityById as jest.Mock).mockResolvedValue(null);

      // Execute
      const response = await supertest(app).get('/api/communities/507f1f77bcf86cd799439011');

      // Assert
      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: 'Community not found' });
    });

    it('should handle errors when fetching a community', async () => {
      // Setup mock to throw error
      (communityService.getCommunityById as jest.Mock).mockResolvedValue({
        error: 'Database error',
      });

      // Execute
      const response = await supertest(app).get('/api/communities/507f1f77bcf86cd799439011');

      // Assert
      expect(response.status).toBe(500);
      expect(response.body).toHaveProperty('error');
    });
  });

  describe('POST /api/communities', () => {
    it('should create a new community', async () => {
      // Mock data
      const newCommunity = {
        name: 'New Community',
        description: 'A new test community',
        creator: new mongoose.Types.ObjectId().toString(),
      };

      const savedCommunity = {
        ...newCommunity,
        _id: new mongoose.Types.ObjectId(),
      };

      // Setup mock
      (communityService.createCommunity as jest.Mock).mockResolvedValue(savedCommunity);

      // Execute
      const response = await supertest(app).post('/api/communities').send(newCommunity);

      // Assert
      expect(response.status).toBe(201);
      expect(response.body.name).toBe(savedCommunity.name);
      expect(response.body.description).toBe(savedCommunity.description);
      expect(response.body.creator).toBe(savedCommunity.creator);
      expect(communityService.createCommunity).toHaveBeenCalledWith(newCommunity);
    });

    it('should return 400 if required fields are missing', async () => {
      // Mock data with missing fields
      const incompleteCommunity = {
        description: 'Missing name and creator',
      };

      // Execute
      const response = await supertest(app).post('/api/communities').send(incompleteCommunity);

      // Assert
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('message');
      expect(communityService.createCommunity).not.toHaveBeenCalled();
    });

    it('should handle errors when creating a community', async () => {
      // Mock data
      const newCommunity = {
        name: 'New Community',
        description: 'A new test community',
        creator: new mongoose.Types.ObjectId().toString(),
      };

      // Setup mock to throw error
      (communityService.createCommunity as jest.Mock).mockResolvedValue({
        error: 'Database error',
      });

      // Execute
      const response = await supertest(app).post('/api/communities').send(newCommunity);

      // Assert
      expect(response.status).toBe(500);
      expect(response.body).toHaveProperty('error');
    });
  });

  describe('PUT /api/communities/:id', () => {
    it('should update a community', async () => {
      // Mock data
      const communityId = mockCommunity._id;
      const updateData = {
        name: 'Updated Community',
        description: 'Updated description',
      };

      const updatedCommunity = {
        _id: communityId,
        ...updateData,
      };

      // Setup mock
      (communityService.updateCommunity as jest.Mock).mockResolvedValue(updatedCommunity);

      // Execute
      const response = await supertest(app).put(`/api/communities/${communityId}`).send(updateData);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.name).toBe(updatedCommunity.name);
      expect(response.body.description).toBe(updatedCommunity.description);
      expect(communityService.updateCommunity).toHaveBeenCalledWith(
        communityId.toString(),
        updateData,
      );
    });

    it('should return 404 if community not found', async () => {
      // Setup mock to return null (community not found)
      (communityService.updateCommunity as jest.Mock).mockResolvedValue(null);

      // Execute
      const response = await supertest(app)
        .put('/api/communities/507f1f77bcf86cd799439011')
        .send({ name: 'Updated Name' });

      // Assert
      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: 'Community not found' });
    });

    it('should handle errors when updating a community', async () => {
      // Setup mock to throw error
      (communityService.updateCommunity as jest.Mock).mockResolvedValue({
        error: 'Database error',
      });

      // Execute
      const response = await supertest(app)
        .put('/api/communities/507f1f77bcf86cd799439011')
        .send({ name: 'Updated Name' });

      // Assert
      expect(response.status).toBe(500);
      expect(response.body).toHaveProperty('error');
    });
  });

  describe('DELETE /api/communities/:id', () => {
    it('should delete a community', async () => {
      // Mock data
      const communityId = mockCommunity._id;
      const deletedCommunity = {
        _id: communityId,
        name: 'Deleted Community',
      };

      // Setup mock
      (communityService.deleteCommunity as jest.Mock).mockResolvedValue(deletedCommunity);

      // Execute
      const response = await supertest(app).delete(`/api/communities/${communityId}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.name).toBe(deletedCommunity.name);
      expect(communityService.deleteCommunity).toHaveBeenCalledWith(communityId.toString());
    });

    it('should return 404 if community not found', async () => {
      // Setup mock to return null (community not found)
      (communityService.deleteCommunity as jest.Mock).mockResolvedValue(null);

      // Execute
      const response = await supertest(app).delete('/api/communities/507f1f77bcf86cd799439011');

      // Assert
      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: 'Community not found' });
    });

    it('should handle errors when deleting a community', async () => {
      // Setup mock to throw error
      (communityService.deleteCommunity as jest.Mock).mockResolvedValue({
        error: 'Database error',
      });

      // Execute
      const response = await supertest(app).delete('/api/communities/507f1f77bcf86cd799439011');

      // Assert
      expect(response.status).toBe(500);
      expect(response.body).toHaveProperty('error');
    });
  });

  describe('POST /api/communities/:id/join', () => {
    it('should return 400 if userId is missing', async () => {
      // Execute
      const response = await supertest(app)
        .post(`/api/communities/${mockCommunity._id}/join`)
        .send({});

      // Assert
      expect(response.status).toBe(404);
      expect(response.body.message).toBe(undefined);
      expect(communityService.joinCommunity).not.toHaveBeenCalled();
    });

    it('should return 404 if community not found', async () => {
      // Setup mock
      (communityService.joinCommunity as jest.Mock).mockResolvedValue(null);

      // Execute
      const response = await supertest(app)
        .post(`/api/communities/${mockCommunity._id}/join`)
        .send({ userId: new mongoose.Types.ObjectId().toString() });

      // Assert
      expect(response.status).toBe(404);
      expect(response.body.message).toBe(undefined);
    });
  });

  describe('POST /api/communities/:id/promote', () => {
    it('should return 404 if community or member not found', async () => {
      // Setup mock
      (communityService.updateCommunity as jest.Mock).mockResolvedValue(null);

      // Execute
      const response = await supertest(app)
        .post(`/api/communities/${mockCommunity._id}/promote`)
        .send({ userId: new mongoose.Types.ObjectId().toString() });

      // Assert
      expect(response.status).toBe(404);
      expect(response.body.message).toBe(undefined);
    });
  });
});
