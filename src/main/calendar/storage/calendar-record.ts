import type { AccountId } from '@shared/accounts/account-id';
import type { CalendarColor } from '@shared/calendar/models/calendar-color';
import type { CalendarId } from '@shared/calendar/models/calendar-id';
import type { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';

/**
 * A calendar as the main process keeps it, with the provider's own id and sync state, which never
 * reach a window.
 */
export interface CalendarRecord {
  readonly id: CalendarId;
  readonly source: CalendarSourceKind;
  readonly accountId?: AccountId | undefined;
  /** Graph's calendar id, the CalDAV collection's URL, or the subscription's URL. */
  readonly remoteId?: string | undefined;
  readonly name: string;
  readonly color: CalendarColor;
  readonly isVisible: boolean;
  readonly isReadOnly: boolean;
  /** CalDAV's ctag, to skip fetching a calendar that has not changed. */
  readonly syncToken?: string | undefined;
  readonly lastSyncedAt?: string | undefined;
  readonly syncError?: string | undefined;
  readonly sortOrder: number;
}
