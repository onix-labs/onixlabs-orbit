import { outlookCategoryColor } from '@shared/calendar/categories/outlook-category-color';
import type { EventCategory } from '@shared/calendar/models/event-category';

import { CategoryListOutcome } from './category-list-outcome';
import type { RemoteCategory } from './remote-category';
import type { StoredCategoryList } from './stored-category-list';

/**
 * An account's category list as the event window offers it, each with the colour Orbit draws it in.
 * @param list The list kept for the account, if any.
 * @returns Returns the categories, or `undefined` when there is no list to offer.
 */
export function eventCategoriesOf(list: StoredCategoryList | undefined): ReadonlyArray<EventCategory> | undefined {
  if (list?.outcome !== CategoryListOutcome.Listed) {
    return undefined;
  }
  return list.categories.map((category: RemoteCategory): EventCategory => {
    const color: string | undefined = outlookCategoryColor(category.preset);
    return color === undefined ? { name: category.name } : { name: category.name, color };
  });
}
