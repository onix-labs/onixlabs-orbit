import type { AccountProvider } from '@shared/accounts/account-provider';
import type { OrbitEvent } from '@shared/events/orbit-event';

import type { HttpResponse } from '../http/http-response';
import type { CalendarProvider } from '../providers/calendar-provider';
import { SubscriptionFeed } from '../providers/subscription/subscription-feed';
import { FetchedRangeStore } from '../storage/fetched-range-store';
import { CalendarSync } from '../sync/calendar-sync';
import type { CalendarTestBed } from './calendar-test-bed';
import { ManualScheduler } from './manual-scheduler';
import { quietLogger } from './quiet-logger';
import { ScriptedHttpClient } from './scripted-http-client';

/**
 * A sync over a test bed's stores, with the providers a test chooses and no subscriptions.
 * @param bed The test bed.
 * @param providers The providers, by kind of account.
 * @param scheduler What runs the sync's timers, for a test to run them.
 * @returns Returns the sync.
 */
export function createTestSync(
  bed: CalendarTestBed,
  providers: ReadonlyMap<AccountProvider, CalendarProvider>,
  scheduler: ManualScheduler = new ManualScheduler(),
): CalendarSync {
  return new CalendarSync({
    calendars: bed.calendars,
    events: bed.events,
    outbox: bed.outbox,
    unsent: bed.unsent,
    files: bed.files,
    fetchedRanges: new FetchedRangeStore(bed.database),
    categories: bed.categories,
    notices: bed.notices,
    accounts: bed.accounts,
    providers,
    subscriptions: new SubscriptionFeed(
      new ScriptedHttpClient((): HttpResponse => ({ status: 404, headers: {}, body: '' })),
      (): string => 'Europe/London',
    ),
    ids: bed.ids,
    clock: bed.clock,
    scheduler,
    random: (): number => 0.5,
    logger: quietLogger(),
    changed: (reason: string): void => {
      bed.changes.push(reason);
    },
    post: (event: OrbitEvent): void => {
      bed.posted.push(event);
    },
  });
}
