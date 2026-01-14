import { DatabaseTag } from '../types/types';
import api from './config';

const TAGS_API_URL = `${process.env.REACT_APP_SERVER_URL}/tag`;

/**
 * Follows or unfollows a tag.
 * @param tagName - The name of the tag to follow/unfollow
 * @param username - The username of the user
 * @returns A promise that resolves to the updated tag
 */
const followTag = async (tagName: string, username: string): Promise<DatabaseTag> => {
  const res = await api.post(`${TAGS_API_URL}/tags/follow`, {
    tagName,
    username,
  });
  return res.data;
};

export default followTag;
