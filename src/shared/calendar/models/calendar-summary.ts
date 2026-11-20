import type { AccountId } from '../../accounts/account-id';
import type { CalendarColor } from './calendar-color';
import type { CalendarId } from './calendar-id';
import type { CalendarSourceKind } from './calendar-source-kind';

/**
 * A calendar as the calendar list shows it.
 */
export interface CalendarSummary {
  readonly id: CalendarId;
  readonly name: string;
  readonly color: CalendarColor;
  readonly source: CalendarSourceKind;
  readonly accountId?: AccountId | undefined;
  /** The account's address, or the subscription's address; empty for local calendars. */
  readonly accountLabel: string;
  readonly isVisible: boolean;
  readonly isReadOnly: boolean;
  readonly lastSyncedAt?: string | undefined;
  /** Why the last sync failed, in words a person can read. */
  readonly syncError?: string | undefined;
}
