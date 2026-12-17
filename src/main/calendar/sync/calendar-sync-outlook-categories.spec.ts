import type { Account } from '@shared/accounts/account';
import type { AccountId } from '@shared/accounts/account-id';
import { AccountProvider } from '@shared/accounts/account-provider';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import { beforeEach, describe, expect, it } from 'vitest';

import { CategoryListOutcome } from '../categories/category-list-outcome';
import type { StoredCategoryList } from '../categories/stored-category-list';
import type { HttpRequest } from '../http/http-request';
import type { CalendarProvider } from '../providers/calendar-provider';
import { GraphCalendarProvider } from '../providers/graph/graph-calendar-provider';
import { CalendarTestBed } from '../testing/calendar-test-bed';
import { createTestSync } from '../testing/create-test-sync';
import { FakeGraphServer } from '../testing/fake-graph-server';
import { testAccounts } from '../testing/test-accounts';
import type { CalendarSync } from './calendar-sync';

const outlook: ReadonlyArray<Account> = testAccounts.slice(0, 1);
const hour: number = 60 * 60_000;

function idOf(account: Account | undefined): AccountId {
  if (account === undefined) {
    throw new Error('No Outlook account.');
  }
  return account.id;
}

const outlookId: AccountId = idOf(outlook[0]);

describe('CalendarSync with Outlook categories', (): void => {
  let bed: CalendarTestBed;
  let server: FakeGraphServer;
  let sync: CalendarSync;

  beforeEach(async (): Promise<void> => {
    bed = await new CalendarTestBed(outlook).start();
    server = new FakeGraphServer();
    const provider: GraphCalendarProvider = new GraphCalendarProvider(server, bed.directory, (): string => 'UTC');
    sync = createTestSync(bed, new Map<AccountProvider, CalendarProvider>([[AccountProvider.Microsoft, provider]]));
    server.masterCategories.push(
      { displayName: 'Red category', color: 'preset0' },
      { displayName: 'Board', color: 'preset7' },
      { displayName: 'Plain', color: 'none' },
    );
    server.add({
      subject: 'Board meeting',
      start: { dateTime: '2026-11-25T14:00:00.0000000', timeZone: 'UTC' },
      end: { dateTime: '2026-11-25T15:00:00.0000000', timeZone: 'UTC' },
      categories: ['plain', 'board'],
    });
  });

  async function onlyOccurrence(): Promise<CalendarOccurrence | undefined> {
    const all: ReadonlyArray<CalendarOccurrence> = await bed.service.listOccurrences(
      Date.parse('2026-11-01T00:00:00Z'),
      Date.parse('2027-02-01T00:00:00Z'),
    );
    return all[0];
  }

  async function outlookCalendar(): Promise<CalendarSummary | undefined> {
    return (await bed.service.listCalendars()).find(
      (calendar: CalendarSummary): boolean => calendar.accountId !== undefined,
    );
  }

  function categoryRequests(): ReadonlyArray<HttpRequest> {
    return server.requests.filter((request: HttpRequest): boolean => request.url.includes('/outlook/masterCategories'));
  }

  it('draws an event in the colour of its first category that has one', async (): Promise<void> => {
    await sync.syncNow();

    expect((await onlyOccurrence())?.categoryColor).toBe('#3e7bd6');
  });

  it('offers the account’s categories with their colours to the event window', async (): Promise<void> => {
    await sync.syncNow();

    expect((await outlookCalendar())?.categories).toEqual([
      { name: 'Red category', color: '#e5484d' },
      { name: 'Board', color: '#3e7bd6' },
      { name: 'Plain' },
    ]);
  });

  it('asks for the list again only when a day has passed, or hourly for a category it lacks', async (): Promise<void> => {
    await sync.syncNow();
    await sync.syncNow();
    expect(categoryRequests()).toHaveLength(1);

    server.add({
      subject: 'Trip',
      start: { dateTime: '2026-11-26T14:00:00.0000000', timeZone: 'UTC' },
      end: { dateTime: '2026-11-26T15:00:00.0000000', timeZone: 'UTC' },
      categories: ['Travel'],
    });
    server.masterCategories.push({ displayName: 'Travel', color: 'preset4' });
    await sync.syncNow();
    expect(categoryRequests()).toHaveLength(1);

    bed.clock.time += hour;
    await sync.syncNow();
    expect(categoryRequests()).toHaveLength(2);
    expect((await outlookCalendar())?.categories).toContainEqual({ name: 'Travel', color: '#4caf6a' });
  });

  it('leaves an account without the permission in its calendar’s colours, asking nothing', async (): Promise<void> => {
    bed.directory.ungrantedScopes.add('MailboxSettings.ReadWrite');

    await sync.syncNow();

    expect(categoryRequests()).toHaveLength(0);
    expect((await onlyOccurrence())?.categoryColor).toBeUndefined();
    expect((await outlookCalendar())?.categories).toBeUndefined();
    expect((await outlookCalendar())?.syncError).toBeUndefined();
    const stored: StoredCategoryList | undefined = await bed.categories.get(outlookId);
    expect(stored?.outcome).toBe(CategoryListOutcome.NotGranted);
  });

  it('fetches the colours at the next sync once the account grants the permission', async (): Promise<void> => {
    bed.directory.ungrantedScopes.add('MailboxSettings.ReadWrite');
    await sync.syncNow();

    bed.directory.ungrantedScopes.clear();
    await sync.syncNow();

    expect(categoryRequests()).toHaveLength(1);
    expect((await onlyOccurrence())?.categoryColor).toBe('#3e7bd6');
  });

  it('keeps syncing when Microsoft refuses the list, and does not ask again until tomorrow', async (): Promise<void> => {
    server.refusesCategories = true;

    await sync.syncNow();
    bed.clock.time += 2 * hour;
    await sync.syncNow();

    expect(categoryRequests()).toHaveLength(1);
    expect((await onlyOccurrence())?.title).toBe('Board meeting');
    expect((await onlyOccurrence())?.categoryColor).toBeUndefined();
    expect((await outlookCalendar())?.syncError).toBeUndefined();
    expect(bed.directory.refused).toHaveLength(0);
  });

  it('forgets the list when the account is removed', async (): Promise<void> => {
    await sync.syncNow();

    await sync.forgetAccount(outlookId);

    expect(await bed.categories.get(outlookId)).toBeUndefined();
  });
});
