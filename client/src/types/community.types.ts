export interface Community {
  _id: string;
  title: string;
  description: string;
  categories: string[];
  keywords: string[];
  createdBy: string | User;
  members: CommunityMember[];
  pendingInvites: PendingInvite[];
  createdAt?: Date;
  updatedAt?: Date;
}

export interface User {
  _id: string;
  username: string;
  // other user properties
}

export interface CommunityMember {
  user: string | User;
  role: 'admin' | 'moderator' | 'member';
  joinedAt: Date;
}

export interface PendingInvite {
  user: string | User;
  invitedBy?: string | User;
  invitedAt: Date;
  status?: 'pending' | 'accepted' | 'rejected';
}

export interface CreateCommunityRequest {
  title: string;
  description: string;
  categories: string[];
  keywords: string[];
  creatorId: string;
}
