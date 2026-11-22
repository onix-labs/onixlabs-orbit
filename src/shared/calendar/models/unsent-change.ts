import type { CalendarEventId } from './calendar-event-id';
import type { CalendarId } from './calendar-id';
import type { UnsentChangeKind } from './unsent-change-kind';
import type { UnsentVersion } from './unsent-version';

/**
 * A change the user made that has not reached their account: a clash with a change made elsewhere,
 * or one the account kept refusing. It stays listed until the user decides what to do.
 */
export interface UnsentChange {
  readonly id: number;
  readonly kind: UnsentChangeKind;
  readonly calendarId: CalendarId;
  readonly calendarName: string;
  readonly eventId: CalendarEventId;
  /** What the change was, in a few words: "Changed “Team sync”". */
  readonly summary: string;
  /** Why it did not go: the account's answer, in the user's terms. */
  readonly message: string;
  /** The user's version, when the change was to an event that still exists. */
  readonly mine?: UnsentVersion | undefined;
  /** For a clash: the account's version, as it is now. */
  readonly theirs?: UnsentVersion | undefined;
  readonly createdAt: string;
}
