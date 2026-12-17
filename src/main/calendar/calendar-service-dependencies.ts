import type { EventFileStaging } from './attachments/event-file-staging';
import type { CalendarAccounts } from './calendar-accounts';
import type { CategoryListStore } from './categories/category-list-store';
import type { CalendarSettingsStore } from './storage/calendar-settings-store';
import type { CalendarStore } from './storage/calendar-store';
import type { EventStore } from './storage/event-store';
import type { NoticeStore } from './storage/notice-store';
import type { OutboxStore } from './storage/outbox-store';
import type { UnsentStore } from './storage/unsent-store';
import type { Clock } from './support/clock';
import type { IdSource } from './support/id-source';

/**
 * What {@link CalendarService} is built from.
 */
export interface CalendarServiceDependencies {
  readonly calendars: CalendarStore;
  readonly events: EventStore;
  readonly outbox: OutboxStore;
  readonly unsent: UnsentStore;
  /** The files added to Outlook events in the event window, until they are sent. */
  readonly files: EventFileStaging;
  readonly settings: CalendarSettingsStore;
  readonly categories: CategoryListStore;
  readonly notices: NoticeStore;
  readonly accounts: CalendarAccounts;
  readonly ids: IdSource;
  readonly clock: Clock;
  /** Asks the sync to send queued changes soon (it never waits for them). */
  readonly requestSync: () => void;
  /** Tells every window that calendars or events changed. */
  readonly changed: (reason: string) => void;
}
