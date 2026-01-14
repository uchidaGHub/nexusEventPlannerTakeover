import AVAILABLE_CATEGORIES from '../utils/categories';

// eslint-disable-next-line import/prefer-default-export
export { AVAILABLE_CATEGORIES };

export const orderTypeDisplayName = {
  newest: 'Newest',
  unanswered: 'Unanswered',
  active: 'Active',
  mostViewed: 'Most Viewed',
} as const;
