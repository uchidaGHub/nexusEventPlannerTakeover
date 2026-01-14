import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  dateJoined: { type: Date, default: Date.now },
  bio: { type: String, default: '' },
  interests: {
    type: [String],
    default: [],
    validate: [
      function validateInterestsLimit(val: string[]) {
        return val.length <= 3;
      },
      'Cannot have more than 3 interests',
    ],
  },
});

// eslint-disable-next-line @typescript-eslint/naming-convention
const User = mongoose.models.User || mongoose.model('User', userSchema);

export default User;
