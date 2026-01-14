import mongoose from 'mongoose';

const communitySchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    default: '',
  },
  creator: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  members: [
    {
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
      role: {
        type: String,
        enum: ['member', 'admin'],
        default: 'member',
      },
      joinedAt: {
        type: Date,
        default: Date.now,
      },
    },
  ],
  categories: [String],
  createdAt: {
    type: Date,
    default: Date.now,
  },
  pendingInvites: [
    {
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      invitedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      status: {
        type: String,
        enum: ['pending', 'accepted', 'rejected'],
        default: 'pending',
      },
      invitedAt: {
        type: Date,
        default: Date.now,
      },
    },
  ],
});

// eslint-disable-next-line import/prefer-default-export
export const community = mongoose.model('Community', communitySchema);
export default community;
