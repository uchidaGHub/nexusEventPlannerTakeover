import mongoose from 'mongoose';
import userSchema from '../../../models/schema/user.schema';

describe('User Schema', () => {
  // Create a test model using the schema
  const UserModel = mongoose.model('TestUser', userSchema);

  describe('arrayLimit validator', () => {
    it('should accept arrays with 10 or fewer interests', async () => {
      // Create a user with exactly 10 interests
      const validUser = new UserModel({
        username: 'testuser',
        password: 'password123',
        interests: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
      });

      // Validate the user
      const validationError = validUser.validateSync();
      expect(validationError).toBeUndefined();
    });

    it('should reject arrays with more than 10 interests', async () => {
      // Create a user with 11 interests (exceeding the limit)
      const invalidUser = new UserModel({
        username: 'testuser',
        password: 'password123',
        interests: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'],
      });

      // Validate the user
      const validationError = invalidUser.validateSync();

      // Check that validation failed
      expect(validationError).toBeDefined();
      expect(validationError?.errors.interests).toBeDefined();
      expect(validationError?.errors.interests.message).toBe('Exceeds the limit of 10 interests');
    });
  });

  describe('Schema validation', () => {
    it('should require username and password', async () => {
      // Create a user without required fields
      const invalidUser = new UserModel({});

      // Validate the user
      const validationError = invalidUser.validateSync();

      // Check that validation failed
      expect(validationError).toBeDefined();
      expect(validationError?.errors.username).toBeDefined();
      expect(validationError?.errors.password).toBeDefined();
    });

    it('should set default values', async () => {
      // Create a minimal valid user
      const user = new UserModel({
        username: 'testuser',
        password: 'password123',
      });

      // Check default values
      expect(user.bio).toBe('');
      expect(user.interests).toEqual([]);
      expect(user.createdAt).toBeInstanceOf(Date);
      expect(user.dateJoined).toBeInstanceOf(Date);
    });
  });
});
