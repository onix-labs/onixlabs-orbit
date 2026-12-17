import type { CategoryListOutcome } from './category-list-outcome';
import type { RemoteCategory } from './remote-category';

/**
 * What asking an account for its category list brought: the list, or why there is none.
 */
export interface RemoteCategoryList {
  readonly outcome: CategoryListOutcome;
  /** Empty unless the outcome is `Listed`. */
  readonly categories: ReadonlyArray<RemoteCategory>;
}
