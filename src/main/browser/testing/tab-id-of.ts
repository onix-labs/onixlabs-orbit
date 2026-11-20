import { isTabId } from '@shared/browser/is-tab-id';
import type { TabId } from '@shared/browser/tab-id';

/**
 * A tab id from a string, for tests.
 * @param value The id, such as `tab-1`.
 * @returns Returns the id.
 */
export function tabIdOf(value: string): TabId {
  if (!isTabId(value)) {
    throw new Error(`${value} is not a tab id.`);
  }
  return value;
}
