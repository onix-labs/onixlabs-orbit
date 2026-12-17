import type { AccountId } from '../../accounts/account-id';
import type { CalendarColor } from './calendar-color';
import type { CalendarId } from './calendar-id';
import type { CalendarSourceKind } from './calendar-source-kind';
import type { EventCategory } from './event-category';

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
  /**
   * The categories its account keeps (Outlook's category list), with their colours, for the event
   * window to offer; `undefined` where the account keeps none or Orbit may not read it.
   */
  readonly categories?: ReadonlyArray<EventCategory> | undefined;
}
