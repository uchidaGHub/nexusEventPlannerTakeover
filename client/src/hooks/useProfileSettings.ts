import { useState, useEffect, useContext, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  getUserByUsername,
  deleteUser,
  resetPassword,
  updateBiography,
  updateInterests,
} from '../services/userService';
import * as communityService from '../services/communityService';
import UserContext from '../contexts/UserContext';
import { SafeDatabaseUser } from '../types/types';

// Define the mapping from specific interests to umbrella categories
const interestToCategoryMap = {
  // Technology category
  'Programming': 'Technology',
  'Software': 'Technology',
  'Computers': 'Technology',
  'AI': 'Technology',
  'Artificial Intelligence': 'Technology',
  'Robotics': 'Technology',
  'Cybersecurity': 'Technology',
  'Web Development': 'Technology',
  'Mobile': 'Technology',
  'Gadgets': 'Technology',
  'Electronics': 'Technology',
  'Tech': 'Technology',

  // Gaming category
  'Video Games': 'Gaming',
  'Board Games': 'Gaming',
  'Esports': 'Gaming',
  'RPG': 'Gaming',
  'FPS': 'Gaming',
  'MMORPG': 'Gaming',
  'Strategy Games': 'Gaming',
  'Games': 'Gaming',

  // Sports category
  'Football': 'Sports',
  'Soccer': 'Sports',
  'Basketball': 'Sports',
  'Baseball': 'Sports',
  'Tennis': 'Sports',
  'Golf': 'Sports',
  'Hockey': 'Sports',
  'Fitness': 'Sports',
  'Exercise': 'Sports',
  'Athletics': 'Sports',
  'Olympics': 'Sports',

  // Music category
  'Songs': 'Music',
  'Artists': 'Music',
  'Bands': 'Music',
  'Concerts': 'Music',
  'Festivals': 'Music',
  'Instruments': 'Music',
  'Rock': 'Music',
  'Pop': 'Music',
  'Jazz': 'Music',
  'Classical': 'Music',
  'Hip Hop': 'Music',
  'Rap': 'Music',

  // Art category
  'Painting': 'Art',
  'Drawing': 'Art',
  'Sculpture': 'Art',
  'Photography': 'Art',
  'Design': 'Art',
  'Graphic Design': 'Art',
  'Animation': 'Art',
  'Crafts': 'Art',
  'Architecture': 'Art',

  // Education category
  'Learning': 'Education',
  'Teaching': 'Education',
  'School': 'Education',
  'College': 'Education',
  'University': 'Education',
  'Academic': 'Education',
  'Courses': 'Education',
  'Training': 'Education',
  'Languages': 'Education',
  'History': 'Education',
  'Literature': 'Education',
  'Philosophy': 'Education',

  // Science category
  'Physics': 'Science',
  'Chemistry': 'Science',
  'Biology': 'Science',
  'Astronomy': 'Science',
  'Space': 'Science',
  'Medicine': 'Science',
  'Research': 'Science',
  'Mathematics': 'Science',
  'Math': 'Science',
  'Engineering': 'Science',
  'Environment': 'Science',
  'Climate': 'Science',

  // Entertainment category
  'Movies': 'Entertainment',
  'Film': 'Entertainment',
  'TV': 'Entertainment',
  'Television': 'Entertainment',
  'Shows': 'Entertainment',
  'Series': 'Entertainment',
  'Comedy': 'Entertainment',
  'Drama': 'Entertainment',
  'Anime': 'Entertainment',
  'Comics': 'Entertainment',
  'Celebrities': 'Entertainment',
  'Streaming': 'Entertainment',

  // Food category
  'Cooking': 'Food',
  'Recipes': 'Food',
  'Baking': 'Food',
  'Cuisine': 'Food',
  'Restaurants': 'Food',
  'Dining': 'Food',
  'Culinary': 'Food',
  'Nutrition': 'Food',
  'Vegetarian': 'Food',
  'Vegan': 'Food',
  'Desserts': 'Food',
  'Beverages': 'Food',
  'Drinks': 'Food',

  // Travel category
  'Tourism': 'Travel',
  'Destinations': 'Travel',
  'Vacations': 'Travel',
  'Adventure': 'Travel',
  'Hiking': 'Travel',
  'Backpacking': 'Travel',
  'Sightseeing': 'Travel',
  'Culture': 'Travel',
  'International': 'Travel',
  'Hotels': 'Travel',
  'Transportation': 'Travel',
  'Cruises': 'Travel',
};

// Generate the available interests from the keys of the mapping
export const AVAILABLE_INTERESTS = [
  // Include the main categories
  'Technology',
  'Gaming',
  'Sports',
  'Music',
  'Art',
  'Education',
  'Science',
  'Entertainment',
  'Food',
  'Travel',
  // Add all the specific interests
  ...Object.keys(interestToCategoryMap),
].sort();

// For debugging
interface Community {
  _id: string;
  title: string;
  description: string;
  members: Array<{
    user: string | { _id: string };
    role: string;
  }>;
}

/**
 * A custom hook to encapsulate all logic/state for the ProfileSettings component.
 */
const useProfileSettings = () => {
  const { username } = useParams<{ username: string }>();
  const navigate = useNavigate();
  const userContextValue = useContext(UserContext);
  const user = userContextValue?.user;

  // Add this check at the beginning of your hook
  useEffect(() => {
    if (!username && user?.username) {
      // If no username in URL but we have a logged-in user, redirect to their profile
      navigate(`/profile/${user.username}`);
    } else if (!username && !user?.username) {
      navigate('/');
    }
  }, [username, user, navigate]);

  // Local state
  const [userData, setUserData] = useState<SafeDatabaseUser | null>(null);
  const [userCommunities, setUserCommunities] = useState<Community[]>([]);
  const [loadingCommunities, setLoadingCommunities] = useState(false);
  const [hasFetched, setHasFetched] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [biography, setBiography] = useState<string>('');
  const [editBioMode, setEditBioMode] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // For delete-user confirmation modal
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const [showPassword, setShowPassword] = useState(false);

  const canEditProfile =
    user?.username && userData?.username ? user.username === userData.username : false;

  const [recommendedCommunities, setRecommendedCommunities] = useState<Community[]>([]);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);

  // At the beginning of your hook, declare function references
  let loadRecommendedCommunities: () => Promise<void>;

  // Define refreshUserCommunities before using it
  const refreshUserCommunities = async (): Promise<Community[] | null> => {
    try {
      const userId = userData?._id || localStorage.getItem('userId');
      if (!userId) {
        return null;
      }

      try {
        const fetchedCommunities = await communityService.getUserCommunities(userId.toString());
        if (user?._id === userData?._id) {
          localStorage.setItem('userCommunities', JSON.stringify(fetchedCommunities));
        }
        if (typeof setUserCommunities === 'function') {
          setUserCommunities(fetchedCommunities);
        }
        return fetchedCommunities;
      } catch (error) {
        const cachedCommunities = localStorage.getItem('userCommunities');
        if (cachedCommunities) {
          return JSON.parse(cachedCommunities) as Community[];
        }
        return null;
      }
    } catch (error) {
      return null;
    }
  };

  const fetchUserData = useCallback(async () => {
    if (!username) {
      return;
    }

    try {
      setLoading(true);
      const userDataResponse = await getUserByUsername(username);
      setUserData(userDataResponse);

      if (userDataResponse && userDataResponse._id) {
        try {
          const communities = await communityService.getUserCommunities(
            userDataResponse._id.toString(),
          );
          setUserCommunities(communities);
        } catch (communityError) {
          setUserCommunities([]);
        }
      }

      if (userDataResponse && userDataResponse.bio) {
        setBiography(userDataResponse.bio);
      }

      setLoading(false);
    } catch (error) {
      setLoading(false);
    }
  }, [username, setUserData, setUserCommunities, setBiography, setLoading]);

  /**
   * Toggles the visibility of the password fields.
   */
  const togglePasswordVisibility = () => {
    setShowPassword(prevState => !prevState);
  };

  /**
   * Validate the password fields before attempting to reset.
   */
  const validatePasswords = () => {
    if (newPassword.trim() === '' || confirmNewPassword.trim() === '') {
      setErrorMessage('Please enter and confirm your new password.');
      return false;
    }
    if (newPassword !== confirmNewPassword) {
      setErrorMessage('Passwords do not match.');
      return false;
    }
    return true;
  };

  /**
   * Handler for resetting the password
   */
  const handleResetPassword = async () => {
    if (!username) return;
    if (!validatePasswords()) {
      return;
    }
    try {
      await resetPassword(username, newPassword);
      setSuccessMessage('Password reset successful!');
      setErrorMessage(null);
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (error) {
      setErrorMessage('Failed to reset password.');
      setSuccessMessage(null);
    }
  };

  /**
   * Handler for updating the biography
   */
  const handleUpdateBiography = async () => {
    if (!username) return;

    try {
      // Call the API to update the biography
      const updatedUser = await updateBiography(username, biography);

      // Update the local user data
      setUserData(updatedUser);

      // Exit edit mode
      setEditBioMode(false);

      // No success message to avoid the issue
      setErrorMessage(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to update biography');
    }
  };

  /**
   * Handler for deleting the user (triggers confirmation modal)
   */
  const handleDeleteUser = () => {
    if (!username) return;
    setShowConfirmation(true);
    setPendingAction(() => async () => {
      try {
        await deleteUser(username);
        setSuccessMessage(`User "${username}" deleted successfully.`);
        setErrorMessage(null);
        navigate('/');
      } catch (error) {
        setErrorMessage('Failed to delete user.');
        setSuccessMessage(null);
      } finally {
        setShowConfirmation(false);
      }
    });
  };

  const handleAddInterest = async (interest: string) => {
    if (!userData || !userData.username) return;

    try {
      // Get current interests or empty array if undefined
      const currentInterests = userData.interests || [];

      // Check if interest already exists
      if (currentInterests.includes(interest)) {
        setErrorMessage('This interest is already added.');
        return;
      }

      // Check maximum interests limit
      if (currentInterests.length >= 5) {
        setErrorMessage('Maximum of 5 interests allowed.');
        return;
      }

      const updatedInterests = [...currentInterests, interest];
      const updatedUser = await updateInterests(userData.username, updatedInterests);

      // Update the local state with the new user data
      setUserData(prevData => {
        if (!prevData) return updatedUser;
        return {
          ...prevData,
          interests: updatedUser.interests,
        };
      });

      setSuccessMessage('Interest added successfully!');
      setErrorMessage(null);
    } catch (error) {
      setErrorMessage('Failed to add interest. Please try again.');
      setSuccessMessage(null);
    }
  };

  const handleDeleteInterest = async (interestToDelete: string) => {
    if (!userData || !userData.username) return;

    try {
      const currentInterests = userData.interests || [];
      const updatedInterests = currentInterests.filter(interest => interest !== interestToDelete);

      const updatedUser = await updateInterests(userData.username, updatedInterests);

      // Update the local state with the new user data
      setUserData(prevData => {
        if (!prevData) return updatedUser;
        return {
          ...prevData,
          interests: updatedUser.interests,
        };
      });

      setSuccessMessage('Interest removed successfully!');
      setErrorMessage(null);

      // Log for debugging
    } catch (error) {
      setErrorMessage('Failed to remove interest. Please try again.');
      setSuccessMessage(null);
    }
  };

  const navigateToCommunity = (communityId: string) => {
    try {
      // Prevent navigation if loading
      if (loadingCommunities) return;

      // Add error handling and logging
      navigate(`/community/${communityId}`);
    } catch (error) {
      setErrorMessage('Failed to navigate to community page.');
    }
  };

  // Fix the joinCommunity function to use community ID instead of name
  const joinCommunity = async (communityId: string): Promise<boolean> => {
    try {
      const userId = user?._id || localStorage.getItem('userId');

      if (!userId) {
        return false;
      }

      // Try to join using the community service
      if (!user) {
        return false;
      }

      await communityService.joinCommunity(communityId, user._id.toString());

      // Refresh communities after joining
      await refreshUserCommunities();

      return true;
    } catch (error) {
      return false;
    }
  };

  const handleLeaveCommunity = async (communityId: string) => {
    // More robust check to ensure user can only leave their own communities
    if (!user || !userData || user._id !== userData._id) {
      setErrorMessage('You can only leave communities from your own profile.');
      return;
    }

    try {
      setLoadingCommunities(true);
      // Find the community before leaving
      const communityToLeave = userCommunities.find(c => c._id === communityId);
      await communityService.leaveCommunity(communityId);
      // Remove the community from userCommunities immediately
      setUserCommunities(prev => prev.filter(c => c._id !== communityId));
      // Add the left community directly to recommendations if it matches interests
      if (communityToLeave && userData?.interests) {
        // Convert everything to lowercase for case-insensitive matching
        const communityTitle = communityToLeave.title.toLowerCase();
        const communityDesc = (communityToLeave.description || '').toLowerCase();
        const communityCategories =
          'categories' in communityToLeave
            ? (communityToLeave as { categories: (string | { name: string })[] }).categories.map(
                c => {
                  if (typeof c === 'string') {
                    return c.toLowerCase();
                  }
                  if (typeof c === 'object' && c !== null && 'name' in c) {
                    return c.name.toLowerCase();
                  }
                  return '';
                },
              )
            : [];

        // Check if any user interest matches
        let matchesInterests = false;
        for (const interest of userData.interests) {
          const lowerInterest = interest.toLowerCase();

          // Check title
          if (communityTitle.includes(lowerInterest)) {
            matchesInterests = true;
            break;
          }

          // Check description
          if (communityDesc.includes(lowerInterest)) {
            matchesInterests = true;
            break;
          }

          // Check categories
          for (const category of communityCategories) {
            if (category.includes(lowerInterest) || lowerInterest.includes(category)) {
              matchesInterests = true;
              break;
            }
          }

          if (matchesInterests) break;
        }

        if (matchesInterests) {
          setRecommendedCommunities(prev => [...prev, communityToLeave]);
        } else {
          /* empty */
        }
      }

      // Also refresh all recommendations
      setTimeout(() => {
        loadRecommendedCommunities();
      }, 1000);

      setSuccessMessage('Successfully left community.');
      setErrorMessage(null);
    } catch (error) {
      setErrorMessage('Failed to leave community. Please try again.');
    } finally {
      setLoadingCommunities(false);
    }
  };

  // Modify the loadRecommendedCommunities function
  loadRecommendedCommunities = async (): Promise<void> => {
    if (loadingRecommendations) {
      return;
    }

    try {
      setLoadingRecommendations(true);
      // Get user ID and interests
      const userId = user?._id || localStorage.getItem('userId');
      const userInterests = userData?.interests || [];

      if (!userId) {
        setLoadingRecommendations(false);
        return;
      }

      // If user has no interests, we can't make good recommendations
      if (userInterests.length === 0) {
        // Get all communities except joined ones
        const userJoinedCommunities = await communityService.getUserCommunities(userId.toString());
        const allCommunities = await communityService.getAllCommunities();
        const joinedCommunityIds = userJoinedCommunities.map((c: Community) => c._id);
        const availableCommunities = allCommunities.filter(
          (community: Community) => !joinedCommunityIds.includes(community._id),
        );

        // Take random 3 communities
        const randomRecommendations = availableCommunities
          .sort(() => 0.5 - Math.random())
          .slice(0, 3);

        setRecommendedCommunities(randomRecommendations);
        setLoadingRecommendations(false);
        return;
      }

      // Get user's joined communities
      const userJoinedCommunities = await communityService.getUserCommunities(userId.toString());
      // Get all communities
      const allCommunities = await communityService.getAllCommunities();
      // Extract IDs of joined communities
      const joinedCommunityIds = userJoinedCommunities.map((c: Community) => c._id);
      // Filter out communities the user has already joined
      const availableCommunities = allCommunities.filter(
        (community: Community) => !joinedCommunityIds.includes(community._id),
      );

      if (availableCommunities.length === 0) {
        setRecommendedCommunities([]);
        setLoadingRecommendations(false);
        return;
      }

      // Calculate relevance score for each community
      const scoredCommunities = availableCommunities.map((community: Community) => {
        let relevanceScore = 0;
        const matchingInterests: string[] = [];

        // Get community title and description
        const communityTitle = (community.title || '').toLowerCase();
        const communityDescription = (community.description || '').toLowerCase();
        // Process user interests
        for (const interest of userInterests) {
          const interestLower = interest.toLowerCase();
          let matched = false;

          // Check title match - more flexible matching
          if (communityTitle.includes(interestLower) || interestLower.includes(communityTitle)) {
            relevanceScore += 10;
            matched = true;
          }

          // Check description match - more flexible matching
          if (
            communityDescription.includes(interestLower) ||
            interestLower.includes(communityDescription)
          ) {
            relevanceScore += 5;
            matched = true;
          }

          // If any match was found, add to matching interests
          if (matched && !matchingInterests.includes(interest)) {
            matchingInterests.push(interest);
          }
        }

        // Log the final score
        return {
          ...community,
          relevanceScore,
          matchingInterests,
        };
      });

      // Filter out communities with no matches (score of 0)
      const matchingCommunities = scoredCommunities.filter(
        (c: { relevanceScore: number }) => c.relevanceScore > 0,
      );
      // If no matching communities, show some random ones
      if (matchingCommunities.length === 0) {
        const randomRecommendations = availableCommunities
          .sort(() => 0.5 - Math.random())
          .slice(0, 3);

        setRecommendedCommunities(randomRecommendations);
      } else {
        // Sort by relevance score
        matchingCommunities.sort(
          (a: { relevanceScore: number }, b: { relevanceScore: number }) =>
            b.relevanceScore - a.relevanceScore,
        );

        // Take top 5
        const recommendations = matchingCommunities.slice(0, 5);
        setRecommendedCommunities(recommendations);
      }
    } catch (error) {
      setRecommendedCommunities([]);
    } finally {
      setLoadingRecommendations(false);
    }
  };

  // Call fetchUserData in your useEffect
  useEffect(() => {
    if (username) {
      fetchUserData();
    } else if (user?.username) {
      navigate(`/profile/${user.username}`);
    } else {
      setLoading(false);
    }

    // Set hasFetched to true to prevent infinite loops
    setHasFetched(true);
  }, [username, user, navigate, fetchUserData]);

  // Add another useEffect to monitor loading state changes
  useEffect(() => {}, [loading]);

  // Update the biography state when user data is loaded
  useEffect(() => {
    if (userData && userData.bio) {
      setBiography(userData.bio);
    }
  }, [userData]);

  const [themeColor, setThemeColor] = useState('#2196f3');

  const handleThemeChange = (color: string) => {
    // Convert hex to RGB for background opacity
    const r = parseInt(color.slice(1, 3), 16);
    const g = parseInt(color.slice(3, 5), 16);
    const b = parseInt(color.slice(5, 7), 16);

    document.documentElement.style.setProperty('--brand-color', color);
    document.documentElement.style.setProperty('--brand-color-rgb', `${r}, ${g}, ${b}`);
    setThemeColor(color);
    localStorage.setItem('themeColor', color);
  };

  // Load saved theme on init
  useEffect(() => {
    const savedColor = localStorage.getItem('themeColor');
    if (savedColor) {
      setThemeColor(savedColor);
      document.documentElement.style.setProperty('--brand-color', savedColor);
    }
  }, []);

  return {
    userData,
    userCommunities,
    loadingCommunities,
    hasFetched,
    newPassword,
    confirmNewPassword,
    loading,
    biography,
    editBioMode,
    successMessage,
    errorMessage,
    showConfirmation,
    pendingAction,
    showPassword,
    canEditProfile,
    recommendedCommunities,
    loadingRecommendations,
    fetchUserData,
    togglePasswordVisibility,
    validatePasswords,
    handleResetPassword,
    handleUpdateBiography,
    handleDeleteUser,
    handleAddInterest,
    handleDeleteInterest,
    navigateToCommunity,
    joinCommunity,
    handleLeaveCommunity,
    refreshUserCommunities,
    loadRecommendedCommunities,
    setBiography,
    setEditBioMode,
    handleThemeChange,
    themeColor,
  };
};

export default useProfileSettings;
