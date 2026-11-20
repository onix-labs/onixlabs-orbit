import type { AppleReminder } from './apple-reminder';

/**
 * What the pull script prints.
 */
export interface ApplePullOutput {
  readonly missing: boolean;
  readonly reminders: ReadonlyArray<AppleReminder>;
}
