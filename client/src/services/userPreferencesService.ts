import axios from 'axios';

const updateUserPreferences = async (username: string, preferences: { themeColor: string }) => {
  const response = await axios.put(`/api/users/${username}/preferences`, preferences);
  return response.data;
};

export default updateUserPreferences;
