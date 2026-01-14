import TagModel from '../../models/tags.model';
import QuestionModel from '../../models/questions.model';
import {
  checkTagInQuestion,
  addTag,
  processTags,
  getTagCountMap,
  toggleFollowTag,
} from '../../services/tag.service';
import { POPULATED_QUESTIONS, tag1, tag2, tag3 } from '../mockData.models';
import { DatabaseTag, Tag } from '../../types/types';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const mockingoose = require('mockingoose');

// Then create a complete tag object that matches the Tag type
const completeTag1: Tag = {
  name: tag1.name,
  description: tag1.description,
  followers: [],
};

const completeTag2: Tag = {
  name: tag2.name,
  description: tag2.description,
  followers: [],
};

describe('Tag model', () => {
  beforeEach(() => {
    mockingoose.resetAll();
    jest.clearAllMocks();
  });

  describe('addTag', () => {
    test('addTag return tag if the tag already exists', async () => {
      mockingoose(TagModel).toReturn(tag1, 'findOne');

      const result = (await addTag(completeTag1)) as DatabaseTag;

      expect(result._id).toEqual(tag1._id);
    });

    test('addTag return tag id of new tag if does not exist in database', async () => {
      mockingoose(TagModel).toReturn(null, 'findOne');

      const result = await addTag(completeTag2);

      expect(result).toBeDefined();
    });

    test('addTag returns null if findOne throws an error', async () => {
      mockingoose(TagModel).toReturn(new Error('error'), 'findOne');

      const result = await addTag(completeTag1);

      expect(result).toBeNull();
    });

    test('addTag returns null if save throws an error', async () => {
      mockingoose(TagModel).toReturn(null, 'findOne');
      jest.spyOn(TagModel, 'create').mockRejectedValueOnce(new Error('error'));

      const result = await addTag(completeTag2);
      expect(result).toBeNull();
    });
  });

  describe('processTags', () => {
    test('processTags should return the tags of tag names in the collection', async () => {
      mockingoose(TagModel).toReturn(tag1, 'findOne');

      const result = await processTags([tag1, tag2]);

      expect(result.length).toEqual(2);
      expect(result[0]._id).toEqual(tag1._id);
      expect(result[1]._id).toEqual(tag1._id);
    });

    test('processTags should return a list of new tags ids if they do not exist in the collection', async () => {
      mockingoose(TagModel).toReturn(null, 'findOne');

      const result = await processTags([tag1, tag2]);

      expect(result.length).toEqual(2);
    });

    test('processTags should return empty list if an error is thrown when finding tags', async () => {
      mockingoose(TagModel).toReturn(Error('Dummy error'), 'findOne');

      const result = await processTags([tag1, tag2]);

      expect(result.length).toEqual(0);
    });

    test('processTags should return empty list if an error is thrown when saving tags', async () => {
      mockingoose(TagModel).toReturn(null, 'findOne');
      jest.spyOn(TagModel, 'create').mockRejectedValueOnce(new Error('error'));

      const result = await processTags([tag1, tag2]);

      expect(result.length).toEqual(0);
    });
  });

  describe('getTagCountMap', () => {
    test('getTagCountMap should return a map of tag names and their counts', async () => {
      mockingoose(TagModel).toReturn([tag1, tag2, tag3], 'find');
      mockingoose(QuestionModel).toReturn(POPULATED_QUESTIONS, 'find');
      QuestionModel.schema.path('tags', Object);

      const result = await getTagCountMap(); // ) as Map<string, number>;

      if (!result || 'error' in result) {
        throw new Error('Expected map, got undefined or error.');
      }

      expect(result.size).toEqual(3);
      expect(result.get('react')).toEqual(1);
      expect(result.get('javascript')).toEqual(2);
      expect(result.get('android')).toEqual(1);
    });

    test('getTagCountMap should return an object with error if an error is thrown', async () => {
      mockingoose(QuestionModel).toReturn(new Error('error'), 'find');

      const result = await getTagCountMap();

      if (result && 'error' in result) {
        expect(true).toBeTruthy();
      } else {
        expect(false).toBeTruthy();
      }
    });

    test('getTagCountMap should return an object with error if an error is thrown when finding tags', async () => {
      mockingoose(QuestionModel).toReturn(POPULATED_QUESTIONS, 'find');
      mockingoose(TagModel).toReturn(new Error('error'), 'find');

      const result = await getTagCountMap();

      if (result && 'error' in result) {
        expect(true).toBeTruthy();
      } else {
        expect(false).toBeTruthy();
      }
    });

    test('getTagCountMap should return null if TagModel find returns null', async () => {
      mockingoose(QuestionModel).toReturn(POPULATED_QUESTIONS, 'find');
      mockingoose(TagModel).toReturn(null, 'find');

      const result = await getTagCountMap();

      expect(result).toBeNull();
    });

    test('getTagCountMap should return default map if QuestionModel find returns null but not tag find', async () => {
      mockingoose(QuestionModel).toReturn(null, 'find');
      mockingoose(TagModel).toReturn([tag1], 'find');

      const result = (await getTagCountMap()) as Map<string, number>;

      expect(result.get('react')).toBe(0);
    });

    test('getTagCountMap should return null if find returns []', async () => {
      mockingoose(QuestionModel).toReturn([], 'find');
      mockingoose(TagModel).toReturn([], 'find');

      const result = await getTagCountMap();

      expect(result).toBeNull();
    });
  });

  describe('toggleFollowTag', () => {
    const tag1WithFollower = {
      ...tag1,
      followers: ['user1'],
    };

    it('should add username to followed list if does not already exist', async () => {
      mockingoose(TagModel).toReturn(tag1, 'findOne');
      mockingoose(TagModel).toReturn(tag1WithFollower, 'findOneAndUpdate');

      const result = (await toggleFollowTag(tag1.name, 'user1')) as DatabaseTag;

      expect(result._id).toEqual(tag1._id);
      expect(result.followers).toEqual(['user1']);
    });

    it('should remove username from followed list if already exist', async () => {
      mockingoose(TagModel).toReturn(tag1WithFollower, 'findOne');
      mockingoose(TagModel).toReturn(tag1, 'findOneAndUpdate');

      const result = (await toggleFollowTag(tag1WithFollower.name, 'user1')) as DatabaseTag;

      expect(result._id).toEqual(tag1WithFollower._id);
      expect(result.followers).toEqual([]);
    });

    it('should return error if tag with given name is not found', async () => {
      mockingoose(TagModel).toReturn(null, 'findOne');

      const result = (await toggleFollowTag(tag1WithFollower.name, 'user1')) as DatabaseTag;

      expect('error' in result).toBe(true);
    });

    it('should return error if update failed', async () => {
      mockingoose(TagModel).toReturn(tag1, 'findOne');
      mockingoose(TagModel).toReturn(null, 'findOneAndUpdate');

      const result = (await toggleFollowTag(tag1.name, 'user1')) as DatabaseTag;

      expect('error' in result).toBe(true);
    });
  });
  describe('sendNotificationsForNewQuestionWithTags', () => {
    // it('sendNotificationsForNewQuestionWithTags should call createNotification with correct arguments', async () => {
    //   createNotificationSpy.mockResolvedValue(notification1);
    //   mockingoose(TagModel).toReturn([tag1WithFollower, tag2], 'find');
    //
    //   await sendNotificationsForNewQuestionWithTags(
    //     [tag1.name, tag2.name],
    //     'question1',
    //     'questionId1',
    //     'user2',
    //   );
    //
    //   expect(createNotificationSpy).toHaveBeenCalledTimes(1);
    //   expect(createNotificationSpy).toHaveBeenCalledWith({
    //     message: `user2 asked a question with tag "${tag1.name}": "question1"`,
    //     user: 'user1',
    //     notificationType: 'tag',
    //     link: '/question/questionId1',
    //   });
    // });
  });

  describe('checkTagInQuestion', () => {
    const question1 = {
      title: 'title',
      text: 'question',
      tags: [tag1],
      askedBy: 'user1',
      askDateTime: new Date(),
      answers: [],
      views: [],
      upVotes: [],
      downVotes: [],
      comments: [],
      followers: [],
    };

    it('should return true, if any of given tag is part of the question, or false, if not', () => {
      const result1 = checkTagInQuestion(question1, [tag1.name, tag2.name]);
      const result2 = checkTagInQuestion(question1, [tag2.name]);

      expect(result1).toBe(true);
      expect(result2).toBe(false);
    });
  });
});
