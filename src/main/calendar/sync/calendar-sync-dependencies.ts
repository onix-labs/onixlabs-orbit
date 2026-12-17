import type { AccountProvider } from '@shared/accounts/account-provider';
import type { OrbitEvent } from '@shared/events/orbit-event';

import type { AppLogger } from '../../logging/app-logger';
import type { EventFileStaging } from '../attachments/event-file-staging';
import type { CalendarAccounts } from '../calendar-accounts';
import type { CategoryListStore } from '../categories/category-list-store';
import type { CalendarProvider } from '../providers/calendar-provider';
import type { SubscriptionFeed } from '../providers/subscription/subscription-feed';
import type { CalendarStore } from '../storage/calendar-store';
import type { EventStore } from '../storage/event-store';
import type { NoticeStore } from '../storage/notice-store';
import type { OutboxStore } from '../storage/outbox-store';
import type { FetchedRangeStore } from '../storage/fetched-range-store';
import type { UnsentStore } from '../storage/unsent-store';
import type { Clock } from '../support/clock';
import type { IdSource } from '../support/id-source';
import type { TaskScheduler } from '../support/task-scheduler';

/**
 * What {@link CalendarSync} is built from.
 */
export interface CalendarSyncDependencies {
  readonly calendars: CalendarStore;
  readonly events: EventStore;
  readonly outbox: OutboxStore;
  readonly unsent: UnsentStore;
  /** The files waiting to be added to Outlook events. */
  readonly files: EventFileStaging;
  readonly fetchedRanges: FetchedRangeStore;
  readonly categories: CategoryListStore;
  readonly notices: NoticeStore;
  readonly accounts: CalendarAccounts;
  readonly providers: ReadonlyMap<AccountProvider, CalendarProvider>;
  readonly subscriptions: SubscriptionFeed;
  readonly ids: IdSource;
  readonly clock: Clock;
  readonly scheduler: TaskScheduler;
  /** A number from 0 to 1, for jitter. */
  readonly random: () => number;
  readonly logger: AppLogger;
  readonly changed: (reason: string) => void;
  readonly post: (event: OrbitEvent) => void;
}
