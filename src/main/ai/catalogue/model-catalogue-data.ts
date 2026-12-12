import type { FamilyContextWindow } from './family-context-window';
import type { ListedModelPrice } from './listed-model-price';

/**
 * What Orbit knows about models without asking the services: their list prices and the size of
 * their context windows. What a service reports itself (its model list and limits) wins over this,
 * and a price the user enters wins over a listed one.
 */
export interface ModelCatalogueData {
  /** When the file as a whole was last reviewed, as `YYYY-MM-DD`. */
  readonly reviewedOn: string;
  readonly prices: ReadonlyArray<ListedModelPrice>;
  readonly contextWindows: ReadonlyArray<FamilyContextWindow>;
}
