import type { UnsentChange } from '@shared/calendar/models/unsent-change';

/**
 * One change that did not reach the account, as {@link UnsentChanges} shows it.
 */
export interface UnsentRow {
  readonly change: UnsentChange;
  readonly isConflict: boolean;
  readonly heading: string;
  /** The user's version, in words; empty when there is none to show. */
  readonly mine: string;
  /** The account's version after a clash, in words. */
  readonly theirs: string;
}
