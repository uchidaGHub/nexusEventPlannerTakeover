import {
  Answer,
  AnswerResponse,
  DatabaseAnswer,
  DatabaseQuestion,
  PopulatedDatabaseAnswer,
  PopulatedDatabaseQuestion,
  QuestionResponse,
  FakeSOSocket,
} from '../types/types';
import AnswerModel from '../models/answers.model';
import QuestionModel from '../models/questions.model';
import UserModel from '../models/users.model';
import { createNotification } from './notification.service';

let io: FakeSOSocket;

export const initializeSocket = (socket: FakeSOSocket) => {
  io = socket;
};

/**
 * Records the most recent answer time for a given question based on its answers.
 *
 * @param {PopulatedDatabaseQuestion} question - The question containing answers to check.
 * @param {Map<string, Date>} mp - A map storing the most recent answer time for each question.
 */
export const getMostRecentAnswerTime = (
  question: PopulatedDatabaseQuestion,
  mp: Map<string, Date>,
): void => {
  question.answers.forEach((answer: PopulatedDatabaseAnswer) => {
    const currentMostRecent = mp.get(question._id.toString());
    if (!currentMostRecent || currentMostRecent < answer.ansDateTime) {
      mp.set(question._id.toString(), answer.ansDateTime);
    }
  });
};

/**
 * Saves a new answer to the database.
 *
 * @param {Answer} answer - The answer object to be saved.
 * @returns {Promise<AnswerResponse>} - A promise resolving to the saved answer or an error message.
 */
export const saveAnswer = async (answer: Answer): Promise<AnswerResponse> => {
  try {
    const result: DatabaseAnswer = await AnswerModel.create(answer);
    return result;
  } catch (error) {
    return { error: 'Error when saving an answer' };
  }
};

/**
 * Adds an existing answer to a specified question in the database.
 *
 * @param {string} qid - The ID of the question to which the answer will be added.
 * @param {DatabaseAnswer} ans - The answer to associate with the question.
 * @returns {Promise<QuestionResponse>} - A promise resolving to the updated question or an error message.
 */
export const addAnswerToQuestion = async (
  qid: string,
  ans: DatabaseAnswer,
): Promise<QuestionResponse> => {
  try {
    if (!ans || !ans.text || !ans.ansBy || !ans.ansDateTime) {
      throw new Error('Invalid answer');
    }

    const result: DatabaseQuestion | null = await QuestionModel.findOneAndUpdate(
      { _id: qid },
      { $push: { answers: { $each: [ans._id], $position: 0 } } },
      { new: true },
    );

    if (result === null) {
      throw new Error('Error when adding answer to question');
    }
    return result;
  } catch (error) {
    return { error: 'Error when adding answer to question' };
  }
};

/**
 * Sends notifications to all followers of a question when a new answer is added.
 * @param questionId - The ID of the question that was answered.
 * @param answerText - The text of the new answer.
 * @param answerAuthor - The username of the user who provided the answer.
 * @returns {Promise<void>} - A promise that resolves when notifications are sent.
 */
export const sendNotificationsForNewAnswer = async (
  questionId: string,
  answerText: string,
  answerAuthor: string,
): Promise<void> => {
  try {
    const question = await QuestionModel.findById(questionId);

    if (!question) {
      throw new Error('Question not found');
    }

    if (!question.followers || question.followers.length === 0) {
      return; // No followers to notify
    }

    // Get all users that follow this question
    const followers = await UserModel.find({ username: { $in: question.followers } });

    await Promise.all(
      followers.map(async follower => {
        const notification = await createNotification({
          message: `${answerAuthor} answered a question you follow: "${question.title}"`,
          user: follower.username,
          notificationType: 'question',
          link: `/question/${questionId}`,
        });

        if (!('error' in notification) && io) {
          const payload = {
            _id: notification._id.toString(),
            message: notification.message,
            user: follower.username,
            notificationType: notification.notificationType,
            link: notification.link || `/question/${questionId}`,
            read: false,
            createdAt: new Date(),
          };
          io.to(follower.username).emit('notificationUpdate', payload);
        }
      }),
    );
  } catch (error) {
    throw new Error('Error sending notifications for new answer');
  }
};
