import type { Account } from '@shared/accounts/account';
import { AccountProvider } from '@shared/accounts/account-provider';
import { CalendarColor } from '@shared/calendar/models/calendar-color';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import { EditScope } from '@shared/calendar/models/edit-scope';
import { InvitationResponse } from '@shared/calendar/models/invitation-response';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import { UnsentChangeKind } from '@shared/calendar/models/unsent-change-kind';
import { UnsentResolution } from '@shared/calendar/models/unsent-resolution';
import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import type { OrbitEvent } from '@shared/events/orbit-event';
import { beforeEach, describe, expect, it } from 'vitest';

import { AccountSignInRequiredError } from '../../accounts/account-sign-in-required-error';
import { CalendarConflictError } from '../http/calendar-conflict-error';
import { CalendarHttpError } from '../http/calendar-http-error';
import type { HttpResponse } from '../http/http-response';
import type { CalendarProvider } from '../providers/calendar-provider';
import { SubscriptionFeed } from '../providers/subscription/subscription-feed';
import { FetchedRangeStore } from '../storage/fetched-range-store';
import { SyncState } from '../storage/sync-state';
import { CalendarTestBed } from '../testing/calendar-test-bed';
import { draftOf } from '../testing/draft-of';
import { FakeCalendarProvider } from '../testing/fake-calendar-provider';
import { ManualScheduler } from '../testing/manual-scheduler';
import type { ManualTask } from '../testing/manual-task';
import { quietLogger } from '../testing/quiet-logger';
import { remoteEventOf } from '../testing/remote-event-of';
import { ScriptedHttpClient } from '../testing/scripted-http-client';
import { testAccounts } from '../testing/test-accounts';
import { CalendarSync } from './calendar-sync';

const outlook: ReadonlyArray<Account> = testAccounts.slice(0, 1);

describe('CalendarSync', (): void => {
  let bed: CalendarTestBed;
  let provider: FakeCalendarProvider;
  let scheduler: ManualScheduler;
  let sync: CalendarSync;
  let feed: string;

  beforeEach(async (): Promise<void> => {
    bed = await new CalendarTestBed(outlook).start();
    await bed.service.ensureLocalCalendar();
    provider = new FakeCalendarProvider();
    scheduler = new ManualScheduler();
    feed =
      'BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nUID:xmas\r\nDTSTART;VALUE=DATE:20261225\r\nSUMMARY:Christmas Day\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n';
    sync = new CalendarSync({
      calendars: bed.calendars,
      events: bed.events,
      outbox: bed.outbox,
      unsent: bed.unsent,
      files: bed.files,
      fetchedRanges: new FetchedRangeStore(bed.database),
      categories: bed.categories,
      notices: bed.notices,
      accounts: bed.accounts,
      providers: new Map<AccountProvider, CalendarProvider>([[AccountProvider.Microsoft, provider]]),
      subscriptions: new SubscriptionFeed(
        new ScriptedHttpClient((): HttpResponse => ({ status: 200, headers: {}, body: feed })),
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
  });

  async function outlookCalendar(): Promise<CalendarSummary> {
    const calendar: CalendarSummary | undefined = (await bed.service.listCalendars()).find(
      (summary: CalendarSummary): boolean => summary.accountId !== undefined,
    );
    if (calendar === undefined) {
      throw new Error('No Outlook calendar.');
    }
    return calendar;
  }

  it('brings in the account calendars and their events', async (): Promise<void> => {
    provider.events = [remoteEventOf('e1')];
    await sync.syncNow();
    const calendar: CalendarSummary = await outlookCalendar();
    expect(calendar).toMatchObject({ name: 'Calendar', accountLabel: 'matthew@outlook.com', isReadOnly: false });
    const occurrences: ReadonlyArray<CalendarOccurrence> = await bed.service.listOccurrences(
      Date.parse('2026-11-23T00:00:00Z'),
      Date.parse('2026-11-24T00:00:00Z'),
    );
    expect(occurrences).toMatchObject([{ title: 'Planning', calendarId: calendar.id }]);
    expect(sync.status).toMatchObject({ accountsAvailable: true, connectedAccounts: 1, isSyncing: false });
  });

  it('keeps event ids across syncs, and drops what the server no longer has', async (): Promise<void> => {
    provider.events = [remoteEventOf('e1'), remoteEventOf('e2')];
    await sync.syncNow();
    const before: ReadonlyArray<CalendarOccurrence> = await bed.service.listOccurrences(
      0,
      Date.parse('2027-01-01T00:00:00Z'),
    );
    provider.events = [remoteEventOf('e1', { title: 'Planning (renamed)' })];
    await sync.syncNow();
    const after: ReadonlyArray<CalendarOccurrence> = await bed.service.listOccurrences(
      0,
      Date.parse('2027-01-01T00:00:00Z'),
    );
    expect(after).toHaveLength(1);
    expect(after[0]).toMatchObject({ eventId: before[0]?.eventId, title: 'Planning (renamed)' });
  });

  it('announces a new invitation once, by its UID', async (): Promise<void> => {
    provider.events = [
      remoteEventOf('invite', {
        uid: 'meeting-uid',
        isInvitation: true,
        myResponse: ResponseStatus.NeedsAction,
        organizer: { email: 'alex@contoso.com', name: 'Alex' },
      }),
    ];
    await sync.syncNow();
    await sync.syncNow();
    expect(bed.posted).toHaveLength(1);
    expect(bed.posted[0]).toMatchObject({
      kind: 'calendar.invitation-received',
      subjectKey: 'meeting-uid',
      summary: 'Invitation: Planning from Alex',
    });
  });

  it('does not announce an invitation mail already imported', async (): Promise<void> => {
    await bed.service.importInvitation(
      'BEGIN:VCALENDAR\r\nMETHOD:REQUEST\r\nBEGIN:VEVENT\r\nUID:meeting-uid\r\nDTSTART:20261125T140000Z\r\nORGANIZER:mailto:alex@contoso.com\r\nEND:VEVENT\r\nEND:VCALENDAR',
    );
    provider.events = [
      remoteEventOf('invite', { uid: 'meeting-uid', isInvitation: true, myResponse: ResponseStatus.NeedsAction }),
    ];
    await sync.syncNow();
    expect(bed.posted).toEqual([]);
  });

  it('sends queued changes before fetching, and keeps the server ids it gets back', async (): Promise<void> => {
    await sync.syncNow();
    const calendar: CalendarSummary = await outlookCalendar();
    const event: CalendarEvent = await bed.service.saveEvent({ scope: EditScope.Series, draft: draftOf(calendar.id) });
    provider.events = [];
    await sync.syncNow();
    expect(provider.saved.map((write: (typeof provider.saved)[number]): string => write.event.title)).toEqual([
      'Dentist',
    ]);
    expect(await bed.events.get(event.id)).toMatchObject({
      remoteId: 'remote-1',
      etag: 'etag-2',
      syncState: SyncState.Synced,
    });
    expect(await bed.outbox.count()).toBe(0);
  });

  it('keeps an unsent change through a fetch that does not have it yet', async (): Promise<void> => {
    await sync.syncNow();
    const calendar: CalendarSummary = await outlookCalendar();
    provider.failNextSave = new AccountSignInRequiredError('account-outlook');
    const event: CalendarEvent = await bed.service.saveEvent({ scope: EditScope.Series, draft: draftOf(calendar.id) });
    await sync.syncNow();
    expect(await bed.events.get(event.id)).toMatchObject({ syncState: SyncState.Pending });
    expect(await bed.outbox.count()).toBe(1);
    expect((await outlookCalendar()).syncError).toBe('Sign in again in Settings › Accounts.');
    await sync.syncNow();
    expect(await bed.outbox.count()).toBe(0);
  });

  it('keeps the server copy when a change conflicts with it', async (): Promise<void> => {
    provider.events = [remoteEventOf('e1')];
    await sync.syncNow();
    const occurrence: CalendarOccurrence | undefined = (
      await bed.service.listOccurrences(0, Date.parse('2027-01-01T00:00:00Z'))
    )[0];
    if (occurrence === undefined) {
      throw new Error('Nothing synced.');
    }
    await bed.service.saveEvent({
      eventId: occurrence.eventId,
      scope: EditScope.Series,
      draft: draftOf(occurrence.calendarId, { title: 'Mine' }),
    });
    provider.failNextSave = new CalendarConflictError('changed');
    provider.events = [remoteEventOf('e1', { title: 'Theirs' })];
    await sync.syncNow();
    expect((await bed.service.getEvent(occurrence.eventId)).title).toBe('Theirs');
    expect(sync.status.message).toContain('Choose which version to keep');
    const [clash] = await bed.service.listUnsent();
    expect(clash).toMatchObject({
      kind: UnsentChangeKind.Conflict,
      summary: 'Changed “Mine”',
      mine: { title: 'Mine' },
      theirs: { title: 'Theirs' },
    });

    await bed.service.resolveUnsent({ id: clash?.id ?? 0, resolution: UnsentResolution.KeepMine });
    await sync.syncNow();

    expect(provider.saved.at(-1)?.event.title).toBe('Mine');
    expect((await bed.service.getEvent(occurrence.eventId)).title).toBe('Mine');
    expect(await bed.service.listUnsent()).toEqual([]);
  });

  it("keeps the server's copy when the user chooses it after a clash", async (): Promise<void> => {
    provider.events = [remoteEventOf('e1')];
    await sync.syncNow();
    const [occurrence] = await bed.service.listOccurrences(0, Date.parse('2027-01-01T00:00:00Z'));
    await bed.service.saveEvent({
      eventId: occurrence?.eventId ?? bed.ids.eventId(),
      scope: EditScope.Series,
      draft: draftOf(occurrence?.calendarId ?? bed.ids.calendarId(), { title: 'Mine' }),
    });
    provider.failNextSave = new CalendarConflictError('changed');
    provider.events = [remoteEventOf('e1', { title: 'Theirs' })];
    await sync.syncNow();
    const saves: number = provider.saved.length;

    const [clash] = await bed.service.listUnsent();
    await bed.service.resolveUnsent({ id: clash?.id ?? 0, resolution: UnsentResolution.KeepTheirs });
    await sync.syncNow();

    expect(provider.saved).toHaveLength(saves);
    expect((await bed.service.getEvent(occurrence?.eventId ?? bed.ids.eventId())).title).toBe('Theirs');
    expect(await bed.service.listUnsent()).toEqual([]);
  });

  it('lists a change the server keeps refusing, marks it unsaved, and sends it on Try Again', async (): Promise<void> => {
    provider.events = [remoteEventOf('e1')];
    await sync.syncNow();
    const [occurrence] = await bed.service.listOccurrences(0, Date.parse('2027-01-01T00:00:00Z'));
    const eventId: CalendarEventId = occurrence?.eventId ?? bed.ids.eventId();
    await bed.service.saveEvent({
      eventId,
      scope: EditScope.Series,
      draft: draftOf(occurrence?.calendarId ?? bed.ids.calendarId(), { title: 'Mine' }),
    });
    for (let attempt: number = 0; attempt < 5; attempt++) {
      provider.failNextSave = new CalendarHttpError('Microsoft answered 400.', 400);
      await sync.syncNow();
    }

    const [refused] = await bed.service.listUnsent();
    expect(refused).toMatchObject({ kind: UnsentChangeKind.Failed, mine: { title: 'Mine' } });
    expect(await bed.outbox.count()).toBe(0);
    expect(sync.status.message).toContain('could not be saved to your account');
    const [shown] = await bed.service.listOccurrences(0, Date.parse('2027-01-01T00:00:00Z'));
    expect(shown).toMatchObject({ title: 'Mine', isUnsaved: true });

    await bed.service.resolveUnsent({ id: refused?.id ?? 0, resolution: UnsentResolution.Retry });
    await sync.syncNow();

    expect(provider.saved.at(-1)?.event.title).toBe('Mine');
    expect(await bed.service.listUnsent()).toEqual([]);
    const [saved] = await bed.service.listOccurrences(0, Date.parse('2027-01-01T00:00:00Z'));
    expect(saved?.isUnsaved).toBeUndefined();
  });

  it("shows the server's copy again when a refused change is discarded", async (): Promise<void> => {
    provider.events = [remoteEventOf('e1')];
    await sync.syncNow();
    const [occurrence] = await bed.service.listOccurrences(0, Date.parse('2027-01-01T00:00:00Z'));
    const eventId: CalendarEventId = occurrence?.eventId ?? bed.ids.eventId();
    await bed.service.saveEvent({
      eventId,
      scope: EditScope.Series,
      draft: draftOf(occurrence?.calendarId ?? bed.ids.calendarId(), { title: 'Mine' }),
    });
    for (let attempt: number = 0; attempt < 5; attempt++) {
      provider.failNextSave = new CalendarHttpError('Microsoft answered 400.', 400);
      await sync.syncNow();
    }
    const [refused] = await bed.service.listUnsent();

    await bed.service.resolveUnsent({ id: refused?.id ?? 0, resolution: UnsentResolution.Discard });
    await sync.syncNow();

    expect((await bed.service.getEvent(eventId)).title).toBe('Planning');
    expect(await bed.service.listUnsent()).toEqual([]);
  });

  it('refuses to settle a change twice', async (): Promise<void> => {
    await expect(bed.service.resolveUnsent({ id: 41, resolution: UnsentResolution.Retry })).rejects.toThrow(
      'already been settled',
    );
  });

  it('sends answers to invitations', async (): Promise<void> => {
    provider.events = [remoteEventOf('invite', { isInvitation: true, myResponse: ResponseStatus.NeedsAction })];
    await sync.syncNow();
    const occurrence: CalendarOccurrence | undefined = (
      await bed.service.listOccurrences(0, Date.parse('2027-01-01T00:00:00Z'))
    )[0];
    if (occurrence === undefined) {
      throw new Error('Nothing synced.');
    }
    await bed.service.respond({ eventId: occurrence.eventId, response: InvitationResponse.Decline });
    await sync.syncNow();
    expect(
      provider.responses.map((response: (typeof provider.responses)[number]): string => response.response),
    ).toEqual([InvitationResponse.Decline]);
  });

  it('fetches subscriptions and replaces them whole', async (): Promise<void> => {
    const record: Awaited<ReturnType<typeof bed.service.addSubscription>> = await bed.service.addSubscription(
      'https://example.com/holidays.ics',
      'Holidays',
      CalendarColor.Green,
    );
    await sync.syncSubscription(record);
    expect(await bed.events.inCalendar(record.id)).toHaveLength(1);
    feed = feed.replace('UID:xmas', 'UID:boxing');
    await sync.syncSubscription(record);
    const events: ReadonlyArray<CalendarEvent> = (await bed.events.inCalendar(record.id)).map(
      (item: Awaited<ReturnType<typeof bed.events.inCalendar>>[number]): CalendarEvent => item.event,
    );
    expect(events.map((event: CalendarEvent): string => event.uid)).toEqual(['boxing']);
    expect(events[0]?.isReadOnly).toBe(true);
  });

  it('runs in the background with jitter, never blocking start', (): void => {
    sync.start();
    expect(scheduler.tasks).toHaveLength(1);
    expect(scheduler.tasks[0]?.delay).toBe(12_500);
    sync.stop();
    expect(scheduler.tasks[0]?.isCancelled).toBe(true);
  });

  it("deletes a removed account's calendars, and any left from an account no longer connected", async (): Promise<void> => {
    provider.events = [remoteEventOf('a')];
    await sync.syncNow();
    const outlookId: Account['id'] | undefined = outlook[0]?.id;
    if (outlookId === undefined) {
      throw new Error('No Outlook account.');
    }
    const calendar: CalendarSummary = await outlookCalendar();
    await sync.forgetAccount(outlookId);
    expect(await bed.calendars.get(calendar.id)).toBeUndefined();
    expect(await bed.events.inCalendar(calendar.id)).toHaveLength(0);
    expect(bed.changes).toContain('accounts');

    const left: CalendarSummary = calendar;
    await bed.calendars.save({
      id: left.id,
      source: CalendarSourceKind.ICloud,
      accountId: testAccounts[1]?.id,
      remoteId: 'https://p52-caldav.icloud.com/1/calendars/home/',
      name: 'Home',
      color: CalendarColor.Cyan,
      isVisible: true,
      isReadOnly: false,
      sortOrder: 5,
    });
    await sync.syncNow();
    expect(await bed.calendars.get(left.id)).toBeUndefined();
  });

  it('applies an incremental fetch without dropping what it did not mention', async (): Promise<void> => {
    provider.events = [remoteEventOf('a'), remoteEventOf('b'), remoteEventOf('c')];
    await sync.syncNow();
    const calendar: CalendarSummary = await outlookCalendar();
    provider.nextFetch = {
      isUnchanged: false,
      isIncremental: true,
      events: [remoteEventOf('b', { title: 'Moved planning' }), remoteEventOf('d', { title: 'New' })],
      removedRemoteIds: ['c', 'never-seen'],
      syncToken: 'token-2',
    };
    await sync.syncNow();
    const titles: ReadonlyArray<string> = (await bed.events.inCalendar(calendar.id))
      .map(
        (record: Awaited<ReturnType<typeof bed.events.inCalendar>>[number]): string =>
          `${record.remoteId ?? ''}:${record.event.title}`,
      )
      .sort();
    expect(titles).toEqual(['a:Planning', 'b:Moved planning', 'd:New']);
    expect((await bed.calendars.get(calendar.id))?.syncToken).toBe('token-2');
  });

  it('catches up on waking after a week asleep, deletions included', async (): Promise<void> => {
    provider.events = [
      remoteEventOf('e1'),
      remoteEventOf('e2', { start: '2026-11-30T10:00:00.000Z', end: '2026-11-30T11:00:00.000Z' }),
    ];
    await sync.syncNow();
    bed.clock.time += 7 * 86_400_000;
    provider.events = [remoteEventOf('e1', { title: 'Planning (moved)' })];

    sync.wake();
    expect(scheduler.tasks.filter((task: ManualTask): boolean => !task.isCancelled)).toHaveLength(1);
    scheduler.runAll();
    await sync.syncNow();

    const titles: ReadonlyArray<string> = (
      await bed.service.listOccurrences(0, Date.parse('2027-01-01T00:00:00Z'))
    ).map((occurrence: CalendarOccurrence): string => occurrence.title);
    expect(titles).toEqual(['Planning (moved)']);
  });

  it('checks again when a window comes to the front, but not straight after a check', async (): Promise<void> => {
    await sync.syncNow();
    scheduler.tasks.length = 0;

    sync.windowFocused();
    expect(scheduler.tasks).toHaveLength(0);

    bed.clock.time += 3 * 60_000;
    sync.windowFocused();
    expect(scheduler.tasks.map((task: ManualTask): number => task.delay)).toEqual([1500]);
  });
});
