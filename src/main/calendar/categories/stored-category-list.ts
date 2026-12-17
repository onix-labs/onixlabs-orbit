import type { RemoteCategoryList } from './remote-category-list';

/**
 * An account's category list as Orbit keeps it, with when it was asked for.
 */
export interface StoredCategoryList extends RemoteCategoryList {
  /** When it was asked for, in milliseconds since the epoch. */
  readonly fetchedAt: number;
}
