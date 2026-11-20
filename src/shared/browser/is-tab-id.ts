import type { TabId } from './tab-id';

/**
 * Checks that a value has the shape of a tab id (`tab-` followed by a number).
 * @param value The value.
 * @returns Returns `true` when it does.
 */
export function isTabId(value: unknown): value is TabId {
  return typeof value === 'string' && /^tab-\d+$/.test(value);
}
