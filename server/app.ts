// The server should run on localhost port 8000.
// This is where you should start writing server-side code for this application.
// startServer() is a function that starts the server
// the server will listen on .env.CLIENT_URL if set, otherwise 8000
import dotenv from 'dotenv';
import express, { Request, Response, NextFunction } from 'express';
import mongoose, { Types } from 'mongoose';
import cors from 'cors';
import { Server } from 'socket.io';
import * as http from 'http';
import session from 'express-session';
import answerController from './controllers/answer.controller';
import questionController from './controllers/question.controller';
import tagController from './controllers/tag.controller';
import commentController from './controllers/comment.controller';
import { FakeSOSocket } from './types/types';
import userController from './controllers/user.controller';
import messageController from './controllers/message.controller';
import chatController from './controllers/chat.controller';
import gameController from './controllers/game.controller';
import communityRoutes from './routes/communityRoutes';
import User from './models/user';
import CommunityInvite from './models/communityInvite';
import { community as Community } from './models/community';
import { Session } from 'express-session';
import notificationController from './controllers/notification.controller';
import eventController from './controllers/event.controller';

dotenv.config();

const MONGO_URL = process.env.MONGODB_URI!;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:3000';

const port = parseInt(process.env.PORT || '8000');

const app = express();
const server = http.createServer(app);
const socket: FakeSOSocket = new Server(server, {
  cors: {
    origin: CLIENT_URL,
    credentials: true,
  },
});

// Session configuration - MUST be before CORS
app.use(
  session({
    secret: 'your-secret-key-here',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === 'production',
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    },
  }),
);

// CORS configuration - MUST be after session
app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  }),
);

// comment
app.use(express.json());

// comment agai
function connectDatabase() {
  return mongoose.connect(MONGO_URL).catch(err => console.log('MongoDB connection error: ', err));
}

function startServer() {
  connectDatabase();
  server.listen(port, () => {
    console.log(`Server is running on port ${port}`);
  });
}

socket.on('connection', socket => {
  console.log('A user connected ->', socket.id);

  socket.on('disconnect', () => {
    console.log('User disconnected');
  });
});

process.on('SIGINT', async () => {
  await mongoose.disconnect();
  socket.close();

  server.close(() => {
    console.log('Server closed.');
    process.exit(0);
  });
});

app.get('/', (_: Request, res: Response) => {
  res.send('hello world');
  res.end();
});

app.use('/question', questionController(socket));
app.use('/tag', tagController(socket));
app.use('/answer', answerController(socket));
app.use('/comment', commentController(socket));
app.use('/messaging', messageController(socket));
app.use('/user', userController(socket));
app.use('/chat', chatController(socket));
app.use('/chat/room/:id', chatController(socket));
app.use('/games', gameController(socket));
app.use('/api/communities', communityRoutes);
app.use('/notification', notificationController(socket));
app.use('/event', eventController());

interface CommunityDocument extends mongoose.Document {
  title: string;
  description: string;
  categories: string[];
  keywords: string[];
  members: Array<{
    user: string;
    role: string;
    joinedAt: Date;
  }>;
  createdAt: Date;
}

// Join community
app.post('/api/communities/:id/join', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const authReq = req as AuthRequest;
    const userId = authReq.user._id;

    const community = await Community.findById(id);
    if (!community) {
      return res.status(404).json({ error: 'Community not found' });
    }

    // Check if already a member
    const existingMember = community.members.find(m => m.user.toString() === userId.toString());
    if (existingMember) {
      return res.status(400).json({ error: 'Already a member' });
    }

    // Add as member with explicit role
    community.members.push({
      user: userId,
      role: 'member',
      joinedAt: new Date(),
    });

    await community.save();

    // Fetch the updated community with populated fields
    const updatedCommunity = await Community.findById(id)
      .populate('members.user', 'username')
      .populate('creator', 'username');

    console.log('Updated community after join:', updatedCommunity);
    res.json(updatedCommunity);
  } catch (error) {
    console.error('Error joining community:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Leave community
app.post('/api/communities/:id/leave', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { userId } = req.body; // Get userId from request body instead of hardcoding

    const updatedCommunity = await Community.findByIdAndUpdate(
      id,
      {
        $pull: {
          members: { user: userId },
        },
      },
      { new: true },
    ).populate('members.user', '_id username');

    if (!updatedCommunity) {
      return res.status(404).json({ error: 'Community not found' });
    }

    res.json(updatedCommunity);
  } catch (error: Error | unknown) {
    console.error('Leave error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

interface AuthRequest extends Request {
  session: Session & { userId?: string };
  user?: any;
}

const auth = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Get the user ID from the session
    const authReq = req as AuthRequest;
    if (!authReq.session || !authReq.session.userId) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const user = await User.findById(authReq.session.userId);
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    (req as AuthRequest).user = user;
    next();
  } catch (error) {
    console.error('Auth error:', error);
    res.status(401).json({ message: 'Authentication failed' });
  }
};

// Get pending invites
app.post('/api/community-invites/pending', auth, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const userId = authReq.user._id; // Get userId from authenticated user
    console.log('Fetching pending invites for user:', userId);

    const invites = await CommunityInvite.find({
      invitedUser: userId,
      status: 'pending',
    })
      .populate({
        path: 'community',
        select: 'title description members',
        populate: { path: 'members.user' },
      })
      .populate('invitedBy', 'username');

    console.log('Found pending invites:', invites);
    res.json(invites);
  } catch (error) {
    console.error('Error fetching invites:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create invite route - prevent duplicates
app.post('/api/community-invites/create', auth, async (req: Request, res: Response) => {
  try {
    const { username, communityId } = req.body;
    const authReq = req as AuthRequest;
    const currentUserId = authReq.user._id;

    console.log('Creating invite:', { username, communityId, currentUserId });

    // Find user by username
    const invitedUser = await User.findOne({ username });
    console.log('Found invited user:', invitedUser);

    if (!invitedUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check for existing invite
    const existingInvite = await CommunityInvite.findOne({
      community: communityId,
      invitedUser: invitedUser._id,
      status: 'pending',
    });

    if (existingInvite) {
      return res.status(400).json({ message: 'Invite already sent to this user' });
    }

    // Create new invite
    const invite = new CommunityInvite({
      community: communityId,
      invitedUser: invitedUser._id,
      invitedBy: currentUserId,
      status: 'pending',
    });

    const savedInvite = await invite.save();
    const populatedInvite = await CommunityInvite.findById(savedInvite._id)
      .populate('community', 'title')
      .populate('invitedBy', 'username');

    res.json({ message: 'Invite sent successfully', invite: populatedInvite });
  } catch (error) {
    console.error('Error creating invite:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Accept invite route
app.post('/api/community-invites/:inviteId/accept', auth, async (req: Request, res: Response) => {
  try {
    const { inviteId } = req.params;
    const { currentUserId } = req.body;

    const invite = await CommunityInvite.findById(inviteId);
    if (!invite) {
      return res.status(404).json({ message: 'Invite not found' });
    }

    if (invite.status !== 'pending') {
      return res.status(400).json({ message: 'Invite is no longer pending' });
    }

    // Update invite status
    invite.status = 'accepted';
    await invite.save();

    // Add user to community
    await Community.findByIdAndUpdate(invite.community, {
      $addToSet: {
        members: {
          user: currentUserId,
          role: 'member',
          joinedAt: new Date(),
        },
      },
    });

    res.json({ message: 'Invite accepted successfully' });
  } catch (error) {
    console.error('Error accepting invite:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Extend the Request type to include user
declare global {
  namespace Express {
    interface Request {
      user?: any;
    }
  }
}

// Create community route
app.post('/api/communities', async (req: Request, res: Response) => {
  try {
    // Log the incoming request
    console.log('Received request body:', req.body);

    // Validate required fields
    if (!req.body.title) {
      return res.status(400).json({ message: 'Title is required' });
    }

    if (!req.body.creator) {
      return res.status(400).json({ message: 'Creator is required' });
    }

    // Create the community document
    const community = new Community({
      title: req.body.title,
      description: req.body.description || '',
      categories: req.body.categories || [],
      creator: req.body.creator,
      members: [
        {
          user: req.body.creator,
          role: 'admin', // Ensure creator is set as admin
          joinedAt: new Date(),
        },
      ],
    });

    console.log('Attempting to save community:', JSON.stringify(community, null, 2));

    // Save the community
    await community.save();

    // Fetch the saved community with populated fields
    const savedCommunity = await Community.findById(community._id)
      .populate('members.user', 'username')
      .populate('creator', 'username');

    console.log('Saved community successfully:', savedCommunity);

    // Return the new community
    res.status(201).json(savedCommunity);
  } catch (error) {
    // Detailed error logging
    console.error('Failed to create community:', {
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
      body: req.body,
    });

    if (error instanceof mongoose.Error.ValidationError) {
      return res.status(400).json({
        message: 'Validation error',
        errors: error.errors,
      });
    }

    res.status(500).json({
      message: 'Failed to create community',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

interface AggregatedMember {
  user: {
    _id: Types.ObjectId;
    username: string;
  };
  role: 'admin' | 'member';
  joinedAt: Date;
}

interface AggregatedCommunity {
  _id: Types.ObjectId;
  title: string;
  description: string;
  creator: {
    _id: Types.ObjectId;
    username: string;
  };
  members: AggregatedMember[];
}

// Get communities route
app.get('/api/communities', auth, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthRequest;
    const userId = authReq.user._id;
    const { view } = req.query; // 'profile' for profile view, undefined for all communities

    if (!userId) {
      return res.status(400).json({ message: 'User ID is required' });
    }

    console.log('Fetching communities for user:', userId, 'with view:', view);

    const userObjectId = new mongoose.Types.ObjectId(userId);

    // Base match condition - for profile view, only show communities where user is a member
    const matchCondition =
      view === 'profile'
        ? { 'members.user': userObjectId } // Only communities where user is a member
        : { $or: [{ creator: userObjectId }, { 'members.user': userObjectId }] }; // All communities user is part of

    console.log('Match condition:', JSON.stringify(matchCondition, null, 2));

    const communities = (await Community.aggregate([
      {
        $match: matchCondition,
      },
      {
        $lookup: {
          from: 'users',
          localField: 'creator',
          foreignField: '_id',
          as: 'creatorData',
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: 'members.user',
          foreignField: '_id',
          as: 'memberUsers',
        },
      },
      {
        $addFields: {
          creator: { $arrayElemAt: ['$creatorData', 0] },
          members: {
            $map: {
              input: '$members',
              as: 'member',
              in: {
                user: {
                  $arrayElemAt: [
                    {
                      $filter: {
                        input: '$memberUsers',
                        as: 'u',
                        cond: { $eq: ['$$u._id', '$$member.user'] },
                      },
                    },
                    0,
                  ],
                },
                role: '$$member.role',
                joinedAt: '$$member.joinedAt',
              },
            },
          },
        },
      },
      {
        $project: {
          '_id': 1,
          'title': 1,
          'description': 1,
          'creator._id': 1,
          'creator.username': 1,
          'members.user._id': 1,
          'members.user.username': 1,
          'members.role': 1,
          'members.joinedAt': 1,
        },
      },
    ])) as AggregatedCommunity[];

    console.log('Found communities:', communities.length);

    // Transform the response to include user's role
    const transformedCommunities = communities
      .map(community => {
        // Check if user is the creator
        const isCreator = community.creator._id.toString() === userObjectId.toString();

        if (isCreator) {
          return {
            _id: community._id,
            title: community.title,
            description: community.description,
            userRole: 'Admin',
          };
        }

        // Check if user is a member
        const memberRecord = community.members.find(
          member => member.user._id.toString() === userObjectId.toString(),
        );

        if (memberRecord) {
          return {
            _id: community._id,
            title: community.title,
            description: community.description,
            userRole: memberRecord.role === 'admin' ? 'Admin' : 'Member',
          };
        }

        // If user is neither creator nor member, don't include this community
        return null;
      })
      .filter(Boolean); // Remove null entries

    console.log('Transformed communities:', JSON.stringify(transformedCommunities, null, 2));
    res.json(transformedCommunities);
  } catch (error) {
    console.error('Server error fetching communities:', error);
    res.status(500).json({
      message: 'Failed to fetch communities',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Update community route
app.put('/api/communities/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { title, description, categories } = req.body;

    console.log('Updating community:', { id, title, description, categories });

    const updatedCommunity = await Community.findByIdAndUpdate(
      id,
      {
        title,
        description,
        categories,
      },
      { new: true },
    );

    if (!updatedCommunity) {
      return res.status(404).json({ message: 'Community not found' });
    }

    console.log('Updated community:', updatedCommunity);
    res.json(updatedCommunity);
  } catch (error) {
    console.error('Error updating community:', error);
    res.status(500).json({ message: 'Failed to update community' });
  }
});

// Get single community route
app.get('/api/communities/:id', auth, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const community = await Community.findById(id)
      .populate('creator', 'username')
      .populate('members.user', 'username');

    if (!community) {
      return res.status(404).json({ message: 'Community not found' });
    }

    res.json(community);
  } catch (error) {
    console.error('Error fetching community:', error);
    res.status(500).json({ message: 'Failed to fetch community' });
  }
});

// Export the app instance
export { app, server, startServer };
