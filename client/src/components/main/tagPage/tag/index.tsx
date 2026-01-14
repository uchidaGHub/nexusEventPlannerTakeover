import React from 'react';
import './index.css';
import { TagData } from '../../../../types/types';
import useTagSelected from '../../../../hooks/useTagSelected';
import useUserContext from '../../../../hooks/useUserContext';
import followTag from '../../../../services/tagsService';

/**
 * Props for the Tag component.
 *
 * t - The tag object.
 * clickTag - Function to handle the tag click event.
 */
interface TagProps {
  t: TagData;
  clickTag: (tagName: string) => void;
}

/**
 * Tag component that displays information about a specific tag.
 * The component displays the tag's name, description, and the number of associated questions.
 * It also triggers a click event to handle tag selection.
 *
 * @param t - The tag object .
 * @param clickTag - Function to handle tag clicks.
 */
const TagView = ({ t, clickTag }: TagProps) => {
  const { tag, setTag } = useTagSelected(t);
  const { user } = useUserContext();

  /**
   * Function to handle following or unfollowing a tag.
   *
   * @param e - The click event.
   */
  const handleFollow = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) return;

    try {
      const updatedTag = await followTag(tag.name, user.username);
      // Update the local state immediately
      if (updatedTag.followers) {
        tag.followers = updatedTag.followers;
        setTag({ ...tag }); // Force a re-render with the new followers list
      }
    } catch (error) {
      throw new Error('Error following/unfollowing tag');
    }
  };

  // Check if the current user is following this tag
  const isFollowing = user && tag.followers && tag.followers.includes(user.username);

  return (
    <div
      className='tagNode'
      onClick={() => {
        clickTag(t.name);
      }}>
      <div className='tagName'>{tag.name}</div>
      <div className='tagDescription'>{tag.description}</div>
      <div className='tagStats'>
        <div>{t.qcnt} questions</div>
        {user && (
          <button
            className={`follow-button ${isFollowing ? 'following' : ''}`}
            onClick={handleFollow}>
            {isFollowing ? 'Following' : 'Follow'}
          </button>
        )}
      </div>
    </div>
  );
};

export default TagView;
