import type { TabId } from '@shared/browser/tab-id';

import type { AllTabsChoiceKind } from './all-tabs-choice-kind';

/**
 * What was pressed in the list of tabs: a tab's line, or its close button.
 */
export interface AllTabsChoice {
  readonly kind: AllTabsChoiceKind;
  readonly tabId: TabId;
}
