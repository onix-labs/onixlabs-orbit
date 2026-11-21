import { isTabId } from '@shared/browser/is-tab-id';

import type { AllTabsChoice } from './all-tabs-choice';
import { AllTabsChoiceKind } from './all-tabs-choice-kind';

/**
 * Reads what was pressed in the list of tabs.
 * @param id The chosen id.
 * @returns Returns the choice, or `undefined` for anything else.
 */
export function readAllTabsChoice(id: string): AllTabsChoice | undefined {
  const [kind, tabId]: ReadonlyArray<string | undefined> = id.split(':', 2);
  if (!isTabId(tabId)) {
    return undefined;
  }
  switch (kind) {
    case AllTabsChoiceKind.Show:
      return { kind: AllTabsChoiceKind.Show, tabId };
    case AllTabsChoiceKind.Close:
      return { kind: AllTabsChoiceKind.Close, tabId };
    default:
      return undefined;
  }
}
