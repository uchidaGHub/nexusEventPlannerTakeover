import { DatabaseQuestion, DatabaseTag, Question, Tag, FakeSOSocket } from '../types/types';
import QuestionModel from '../models/questions.model';
import TagModel from '../models/tags.model';
import { createNotification } from './notification.service';

let io: FakeSOSocket;

export const initializeSocket = (socket: FakeSOSocket) => {
  io = socket;
};

/**
 * Checks if given question contains any tags from the given list.
 *
 * @param {Question} q - The question to check
 * @param {string[]} taglist - The list of tags to check for
 *
 * @returns {boolean} - `true` if any tag is present in the question, `false` otherwise
 */
export const checkTagInQuestion = (q: Question, taglist: string[]): boolean => {
  for (const tagname of taglist) {
    for (const tag of q.tags) {
      if (tagname === tag.name) {
        return true;
      }
    }
  }

  return false;
};

/**
 * Adds a tag to the database if it does not already exist.
 *
 * @param {Tag} tag - The tag to add
 *
 * @returns {Promise<Tag | null>} - The added or existing tag, or `null` if an error occurred
 */
export const addTag = async (tag: Tag): Promise<DatabaseTag | null> => {
  try {
    // Check if a tag with the given name already exists
    const existingTag: DatabaseTag | null = await TagModel.findOne({ name: tag.name });

    if (existingTag) {
      return existingTag;
    }

    // If the tag does not exist, create a new one
    const savedTag: DatabaseTag = await TagModel.create(tag);

    return savedTag;
  } catch (error) {
    return null;
  }
};

/**
 * Processes a list of tags by removing duplicates, checking for existing tags in the database,
 * and adding non-existing tags. Returns an array of the existing or newly added tags.
 * If an error occurs during the process, it is logged, and an empty array is returned.
 *
 * @param tags The array of Tag objects to be processed.
 *
 * @returns A Promise that resolves to an array of Tag objects.
 */
export const processTags = async (tags: Tag[]): Promise<DatabaseTag[]> => {
  try {
    // Extract unique tag names from the provided tags array using a Set to eliminate duplicates
    const uniqueTagNamesSet: Set<string> = new Set(tags.map(tag => tag.name));

    // Create an array of unique Tag objects by matching tag names
    const uniqueTags = [...uniqueTagNamesSet].map(
      name => tags.find(tag => tag.name === name)!, // The '!' ensures the Tag is found, assuming no undefined values
    );

    // Use Promise.all to asynchronously process each unique tag.
    const processedTags = await Promise.all(
      uniqueTags.map(async tag => {
        const dbTag = await addTag(tag);

        if (dbTag) {
          return dbTag; // If the tag does not exist, attempt to add it to the database
        }

        // Throwing an error if addTag fails
        throw new Error(`Error while adding tag: ${tag.name}`);
      }),
    );

    return processedTags;
  } catch (error) {
    return [];
  }
};

/**
 * Gets a map of tags and their corresponding question counts.
 *
 * @returns {Promise<Map<string, number> | null | { error: string }>} - A map of tags to their
 *          counts, `null` if there are no tags in the database, or the error message.
 */
export const getTagCountMap = async (): Promise<Map<string, number> | null | { error: string }> => {
  try {
    const tlist: DatabaseTag[] = await TagModel.find();

    const qlist: (Omit<DatabaseQuestion, 'tags'> & { tags: DatabaseTag[] })[] =
      await QuestionModel.find().populate<{
        tags: DatabaseTag[];
      }>({
        path: 'tags',
        model: TagModel,
      });

    if (!tlist || tlist.length === 0) {
      return null;
    }

    const tmap: Map<string, number> = new Map(tlist.map(t => [t.name, 0]));

    if (qlist != null && qlist !== undefined && qlist.length > 0) {
      qlist.forEach(q => {
        q.tags.forEach(t => {
          tmap.set(t.name, (tmap.get(t.name) || 0) + 1);
        });
      });
    }

    return tmap;
  } catch (error) {
    return { error: 'Error when constructing tag map' };
  }
};

/**
 * Toggles whether a user follows a tag.
 * @param {string} tagName - The name of the tag
 * @param {string} username - The username of the user
 * @returns {Promise<DatabaseTag | { error: string }>} - The updated tag or error message
 */
export const toggleFollowTag = async (
  tagName: string,
  username: string,
): Promise<DatabaseTag | { error: string }> => {
  try {
    // First, find the tag to check if the user is already following it
    const tag = await TagModel.findOne({ name: tagName });

    if (!tag) {
      throw new Error('Tag not found');
    }

    // Check if the user is already following the tag
    const isFollowing = tag.followers && tag.followers.includes(username);

    // Update the tag by either adding or removing the user from followers
    const updateOperation = isFollowing
      ? { $pull: { followers: username } }
      : { $addToSet: { followers: username } };

    const updatedTag = await TagModel.findOneAndUpdate({ name: tagName }, updateOperation, {
      new: true,
    });

    if (!updatedTag) {
      throw new Error('Failed to update tag');
    }

    return updatedTag;
  } catch (error) {
    return { error: 'Error when toggling follow status' };
  }
};

/**
 * Sends notifications to all followers of tags when a new question is created with those tags.
 * @param tagNames - The names of the tags in the new question
 * @param questionTitle - The title of the new question
 * @param questionId - The ID of the new question
 * @param questionAuthor - The username of the user who asked the question
 * @returns {Promise<void>} - A promise that resolves when notifications are sent
 */
export const sendNotificationsForNewQuestionWithTags = async (
  tagNames: string[],
  questionTitle: string,
  questionId: string,
  questionAuthor: string,
): Promise<void> => {
  try {
    // Add await here
    const tagDocs = await TagModel.find({ name: { $in: tagNames } });

    // For each tag, send notifications to its followers
    await Promise.all(
      tagDocs.map(async tag => {
        if (!tag.followers || tag.followers.length === 0) {
          return; // No followers to notify
        }

        await Promise.all(
          tag.followers.map(async (username: string) => {
            const notification = await createNotification({
              message: `${questionAuthor} asked a question with tag "${tag.name}": "${questionTitle}"`,
              user: username,
              notificationType: 'tag',
              link: `/question/${questionId}`,
            });

            if (!('error' in notification) && io) {
              const payload = {
                _id: notification._id.toString(),
                message: notification.message,
                user: notification.user,
                notificationType: notification.notificationType,
                link: notification.link || `/question/${questionId}`,
                read: false,
                createdAt: new Date(),
              };
              io.to(username).emit('notificationUpdate', payload);
            }
          }),
        );
      }),
    );
  } catch (error) {
    throw new Error(
      `Failed to send tag notifications: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
};
