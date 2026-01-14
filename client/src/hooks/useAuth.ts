import { useNavigate } from 'react-router-dom';
import { ChangeEvent, useState } from 'react';
import mongoose from 'mongoose';
import { DatabaseNotification } from '@fake-stack-overflow/shared/types/notification';
import useLoginContext from './useLoginContext';
import { createUser, loginUser } from '../services/userService';
import { getNotifications } from '../services/notificationService';
import { NotificationUpdatePayload } from '../types/types';
/**
 * Custom hook to manage authentication logic, including handling input changes,
 * form submission, password visibility toggling, and error validation for both
 * login and signup processes.
 *
 * @param authType - Specifies the authentication type ('login' or 'signup').
 * @returns {Object} An object containing:
 *   - username: The current value of the username input.
 *   - password: The current value of the password input.
 *   - passwordConfirmation: The current value of the password confirmation input (for signup).
 *   - showPassword: Boolean indicating whether the password is visible.
 *   - err: The current error message, if any.
 *   - handleInputChange: Function to handle changes in input fields.
 *   - handleSubmit: Function to handle form submission.
 *   - togglePasswordVisibility: Function to toggle password visibility.
 */
const useAuth = (authType: 'login' | 'signup') => {
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [passwordConfirmation, setPasswordConfirmation] = useState<string>('');
  const [showPassword, setShowPassword] = useState(false);
  const [err, setErr] = useState<string>('');
  const { setUser } = useLoginContext();
  const navigate = useNavigate();

  /**
   * Toggles the visibility of the password input field.
   */
  const togglePasswordVisibility = () => {
    setShowPassword(prevState => !prevState);
  };

  /**
   * Handles changes in input fields and updates the corresponding state.
   *
   * @param e - The input change event.
   * @param field - The field being updated ('username', 'password', or 'confirmPassword').
   */
  const handleInputChange = (
    e: ChangeEvent<HTMLInputElement>,
    field: 'username' | 'password' | 'confirmPassword',
  ) => {
    const fieldText = e.target.value.trim();

    if (field === 'username') {
      setUsername(fieldText);
    } else if (field === 'password') {
      setPassword(fieldText);
    } else if (field === 'confirmPassword') {
      setPasswordConfirmation(fieldText);
    }
  };

  /**
   * Validates the input fields for the form.
   * Ensures required fields are filled and passwords match (for signup).
   *
   * @returns {boolean} True if inputs are valid, false otherwise.
   */
  const validateInputs = (): boolean => {
    if (username === '' || password === '') {
      setErr('Please enter a username and password');
      return false;
    }

    if (authType === 'signup' && password !== passwordConfirmation) {
      setErr('Passwords do not match');
      return false;
    }

    return true;
  };

  /**
   * Handles the submission of the form.
   * Validates input, performs login/signup, and navigates to the home page on success.
   *
   * @param event - The form submission event.
   */
  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!validateInputs()) {
      return;
    }

    try {
      let user;
      if (authType === 'signup') {
        user = await createUser({ username, password });
      } else if (authType === 'login') {
        user = await loginUser({ username, password });
        // Fetch notifications after successful login
        try {
          const userNotifications = await getNotifications(username);
          // Filter out error responses and get only unread notifications
          const unreadNotifications = userNotifications
            .filter(
              (
                notification,
              ): notification is DatabaseNotification & { _id: mongoose.Types.ObjectId } =>
                !('error' in notification) && !notification.read && '_id' in notification,
            )
            .map(
              notification =>
                ({
                  _id: notification._id.toString(),
                  message: notification.message,
                  user: notification.user,
                  notificationType: notification.notificationType,
                  link: notification.link,
                  read: false,
                }) as NotificationUpdatePayload,
            );
          // Store unread notifications in localStorage
          localStorage.setItem('unreadNotifications', JSON.stringify(unreadNotifications));
          // Set a flag to show notifications dropdown
          localStorage.setItem('showNotifications', 'true');
        } catch (error) {
          throw new Error('Error fetching notifications');
        }
      } else {
        throw new Error('Invalid auth type');
      }

      // Set the user in context and navigate
      setUser(user);
      navigate('/communities');
    } catch (error) {
      setErr((error as Error).message);
    }
  };

  return {
    username,
    password,
    passwordConfirmation,
    showPassword,
    err,
    handleInputChange,
    handleSubmit,
    togglePasswordVisibility,
  };
};

export default useAuth;
