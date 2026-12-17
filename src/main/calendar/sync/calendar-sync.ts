import type { EventAttachment } from '@shared/calendar/models/event-attachment';
import { icsAttachmentBytes } from '@shared/calendar/ical/ics-attachments';
import type { IcsComponent } from '@shared/calendar/ical/ics-component';
import type { IcsReadResult } from '@shared/calendar/ical/ics-read-result';
import { readIcsEvents } from '@shared/calendar/ical/read-ics-events';
import type { Account } from '@shared/accounts/account';
import type { AccountId } from '@shared/accounts/account-id';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { CalendarColor } from '@shared/calendar/models/calendar-color';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import type { CalendarSyncStatus } from '@shared/calendar/models/calendar-sync-status';
import { EditScope } from '@shared/calendar/models/edit-scope';
import type { InvitationResponse } from '@shared/calendar/models/invitation-response';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import { UnsentChangeKind } from '@shared/calendar/models/unsent-change-kind';
import type { IcsEventData } from '@shared/calendar/ical/ics-event-data';

import { AccountSignInRequiredError } from '../../accounts/account-sign-in-required-error';
import { EventFileError } from '../attachments/event-file-error';
import type { OutboxPayload } from '../storage/outbox-payload';
import type { UnsentRecord } from '../storage/unsent-record';
import { CalendarAuthError } from '../http/calendar-auth-error';
import { CalendarConflictError } from '../http/calendar-conflict-error';
import { CalendarNetworkError } from '../http/calendar-network-error';
import { CategoryListOutcome } from '../categories/category-list-outcome';
import { isCategoryRefreshDue } from '../categories/is-category-refresh-due';
import type { RemoteCategoryList } from '../categories/remote-category-list';
import type { StoredCategoryList } from '../categories/stored-category-list';
import { toEventRecord } from '../mapping/to-event-record';
import type { CalendarProvider } from '../providers/calendar-provider';
import type { RemoteCalendar } from '../providers/remote-calendar';
import type { RemoteEvent } from '../providers/remote-event';
import type { RemoteFetchResult } from '../providers/remote-fetch-result';
import type { RemoteSearch } from '../providers/remote-search';
import type { RemoteWriteResult } from '../providers/remote-write-result';
import type { SubscriptionFetchResult } from '../providers/subscription/subscription-fetch-result';
import type { SyncWindow } from '../providers/sync-window';
import { matchesSearchWords } from '../search/matches-search-words';
import { searchWordsOf } from '../search/search-words-of';
import type { CalendarRecord } from '../storage/calendar-record';
import type { EventRecord } from '../storage/event-record';
import type { OutboxEntry } from '../storage/outbox-entry';
import { OutboxOperation } from '../storage/outbox-operation';
import { seriesEndOf } from '../storage/series-end-of';
import { SyncState } from '../storage/sync-state';
import type { CancelTask } from '../support/cancel-task';
import type { AdoptedExceptions } from './adopted-exceptions';
import type { CalendarSyncDependencies } from './calendar-sync-dependencies';

const day: number = 86_400_000;
const minute: number = 60_000;
/** How often account calendars are synced, before jitter. */
const interval: number = 10 * minute;
/** A window coming to the front checks again only when the last check is this old. */
const focusInterval: number = 2 * minute;
/** Subscriptions change rarely; their servers are asked at most hourly. */
const subscriptionInterval: number = 60 * minute;
const pushDelay: number = 1500;
const maximumAttempts: number = 5;
/** How far a search asks the servers to look, either way from now: as far as the search of kept events. */
const searchReach: number = 3653 * day;
/** How many events a search asks each calendar for, in each span. */
const searchLimit: number = 25;
/** How long a search waits for a server before showing what it has without it. */
const searchTimeout: number = 20_000;
const colors: ReadonlyArray<CalendarColor> = Object.values(CalendarColor);

function sameInstant(left: string, right: string): boolean {
  const leftInstant: number = Date.parse(left);
  return Number.isNaN(leftInstant) ? left === right : leftInstant === Date.parse(right);
}

function messageOf(error: unknown): string {
  if (error instanceof AccountSignInRequiredError || error instanceof CalendarAuthError) {
    return error instanceof CalendarAuthError ? error.message : 'Sign in again in Settings › Accounts.';
  }
  if (error instanceof CalendarNetworkError) {
    return 'Offline: showing the last copy Orbit has.';
  }
  return error instanceof Error ? error.message : 'The sync failed.';
}

/** The VEVENT of a stored iCalendar object that a row stands for: the series, or one changed occurrence. */
function componentOf(rawIcs: string, recurrenceId: string | undefined): IcsComponent | undefined {
  const read: IcsReadResult = readIcsEvents(rawIcs, { fallbackTimeZone: 'UTC', ownEmails: [] });
  const index: number = read.events.findIndex(
    (event: IcsEventData): boolean => (event.recurrenceId ?? '') === (recurrenceId ?? ''),
  );
  return index < 0 ? undefined : read.components[index];
}

/**
 * Keeps account calendars and subscriptions in step with their servers, in the background: sends
 * queued changes in order, then fetches each calendar's events for the window around today. Runs
 * every ten minutes with jitter (so many Orbits do not call a server at the same moment), soon
 * after a change, and when asked. Never runs twice at once, and nothing waits for it.
 */
export class CalendarSync {
  private readonly deps: CalendarSyncDependencies;
  private running: Promise<void> | undefined = undefined;
  /** Counts requests to sync, so one made during a run causes another run. */
  private requests: number = 0;
  /** What happened to queued changes during this run, for the status line. */
  private readonly runNotes: Array<string> = [];
  private cancelTimer: CancelTask | undefined = undefined;
  private cancelPush: CancelTask | undefined = undefined;
  private lastSyncedAt: string | undefined = undefined;
  private message: string | undefined = undefined;
  private connectedAccounts: number = 0;
  private isStopped: boolean = false;
  private lastRunStartedAt: number | undefined = undefined;
  /** By account, the categories on events fetched since its category list was last asked for. */
  private readonly seenCategories: Map<AccountId, Set<string>> = new Map<AccountId, Set<string>>();
  /** Counts searches of the accounts, so one overtaken by a newer one answers nothing. */
  private searches: number = 0;

  public constructor(dependencies: CalendarSyncDependencies) {
    this.deps = dependencies;
  }

  public get status(): CalendarSyncStatus {
    return {
      accountsAvailable: this.deps.accounts.isAvailable,
      connectedAccounts: this.connectedAccounts,
      isSyncing: this.running !== undefined,
      lastSyncedAt: this.lastSyncedAt,
      message: this.message,
    };
  }

  /** Starts the background sync: the first run a little after start-up, then on its interval. */
  public start(): void {
    this.isStopped = false;
    this.schedule(5000 + this.deps.random() * 15_000);
  }

  public stop(): void {
    this.isStopped = true;
    this.cancelTimer?.();
    this.cancelPush?.();
  }

  /**
   * The computer woke from sleep: whatever changed meanwhile (deletions included) is fetched now,
   * and the interval starts again from here. A check already running is not doubled.
   */
  public wake(): void {
    this.lastRunStartedAt = undefined;
    this.schedule(pushDelay);
  }

  /** An Orbit window came to the front: checks again, unless it checked a moment ago. */
  public windowFocused(): void {
    const last: number | undefined = this.lastRunStartedAt;
    if (this.running === undefined && (last === undefined || this.deps.clock.now() - last >= focusInterval)) {
      this.schedule(pushDelay);
    }
  }

  /** Sends queued changes soon; several changes in a row are sent together. */
  public requestSoon(): void {
    this.cancelPush?.();
    this.cancelPush = this.deps.scheduler.after(pushDelay, (): void => {
      void this.syncNow();
    });
  }

  /**
   * Syncs now. If a sync is already running, one more runs after it, so a change made during a sync
   * is never missed.
   * @returns Returns when the sync (and any rerun) has finished.
   */
  public async syncNow(): Promise<void> {
    this.requests++;
    if (this.running !== undefined) {
      return this.running;
    }
    this.running = this.runLoop();
    try {
      await this.running;
    } finally {
      this.running = undefined;
    }
  }

  /**
   * Fetches one subscription now, so a new subscription shows its events (or its error) at once.
   * @param calendar The subscription.
   */
  public async syncSubscription(calendar: CalendarRecord): Promise<void> {
    await this.pullSubscription(calendar, true);
    this.deps.changed('sync');
  }

  /**
   * Deletes the calendars of an account that was removed, with their events and queued changes.
   * @param accountId The account.
   */
  public async forgetAccount(accountId: AccountId): Promise<void> {
    await this.deps.categories.delete(accountId);
    this.seenCategories.delete(accountId);
    let removed: number = 0;
    for (const calendar of await this.deps.calendars.list()) {
      if (calendar.accountId === accountId) {
        await this.deps.calendars.delete(calendar.id);
        removed++;
      }
    }
    if (removed > 0) {
      this.deps.changed('accounts');
    }
  }

  /**
   * The repeat of an Outlook or Google series, fetched from the account when the user opens one of
   * its occurrences.
   * @param eventId The occurrence.
   * @returns Returns the rule, or `undefined` when it isn't such an occurrence or can't be fetched.
   */
  public async fetchSeriesRule(eventId: CalendarEventId): Promise<RecurrenceRule | undefined> {
    const record: EventRecord | undefined = await this.deps.events.get(eventId);
    const calendar: CalendarRecord | undefined =
      record === undefined ? undefined : await this.deps.calendars.get(record.event.calendarId);
    const account: Account | undefined = (await this.deps.accounts.list()).find(
      (item: Account): boolean => item.id === calendar?.accountId,
    );
    const provider: CalendarProvider | undefined =
      account === undefined ? undefined : this.deps.providers.get(account.provider);
    if (
      record?.seriesRemoteId === undefined ||
      !record.event.isSeriesInstance ||
      calendar === undefined ||
      account === undefined ||
      provider === undefined
    ) {
      return undefined;
    }
    try {
      return await provider.fetchSeriesRule(account, calendar, record.seriesRemoteId);
    } catch (error: unknown) {
      this.deps.logger.warn('calendar', 'Could not fetch the repeat of a series.', error);
      return undefined;
    }
  }

  /**
   * The files attached to an event: those that came with it, or for Outlook, asked of the account.
   * @param eventId The event.
   * @returns Returns the attachments; none when the account can't be reached.
   */
  public async listAttachments(eventId: CalendarEventId): Promise<ReadonlyArray<EventAttachment>> {
    const record: EventRecord | undefined = await this.deps.events.get(eventId);
    if (record === undefined) {
      return [];
    }
    if (record.event.hasAttachments !== true) {
      return record.event.attachments ?? [];
    }
    const place: readonly [CalendarRecord, Account, CalendarProvider] | undefined = await this.placeOf(record);
    if (place === undefined) {
      return [];
    }
    try {
      return await place[2].listAttachments(place[1], place[0], record);
    } catch (error: unknown) {
      this.deps.logger.warn('calendar', 'Could not list an event’s attachments.', error);
      return [];
    }
  }

  /**
   * The content of a file attached to an event: from the event itself (iCalendar), or fetched from
   * the account (Outlook).
   * @param eventId The event.
   * @param attachmentId The file.
   * @returns Returns the bytes, or `undefined` when there are none to open (a link, say).
   */
  public async fetchAttachment(eventId: CalendarEventId, attachmentId: string): Promise<Uint8Array | undefined> {
    const record: EventRecord | undefined = await this.deps.events.get(eventId);
    if (record === undefined) {
      return undefined;
    }
    if (record.rawIcs !== undefined) {
      const component: IcsComponent | undefined = componentOf(record.rawIcs, record.event.recurrenceId);
      return component === undefined ? undefined : icsAttachmentBytes(component, attachmentId);
    }
    const place: readonly [CalendarRecord, Account, CalendarProvider] | undefined = await this.placeOf(record);
    return place === undefined ? undefined : place[2].fetchAttachment(place[1], place[0], record, attachmentId);
  }

  /**
   * Deletes kept files no queued or unsent change names any more (an event deleted before its files
   * were sent, or a change the user discarded). Run at start-up, before any window adds files.
   */
  public async sweepFiles(): Promise<void> {
    const named: ReadonlyArray<OutboxPayload> = [
      ...(await this.deps.outbox.all()).map((entry: OutboxEntry): OutboxPayload => entry.payload),
      ...(await this.deps.unsent.list()).map((record: UnsentRecord): OutboxPayload => record.payload),
    ];
    await this.deps.files.sweep(
      new Set<string>(
        named.flatMap((payload: OutboxPayload): ReadonlyArray<string> =>
          payload.file === undefined ? [] : [payload.file.id],
        ),
      ),
    );
  }

  private async placeOf(
    record: EventRecord,
  ): Promise<readonly [CalendarRecord, Account, CalendarProvider] | undefined> {
    const calendar: CalendarRecord | undefined = await this.deps.calendars.get(record.event.calendarId);
    const account: Account | undefined = (await this.deps.accounts.list()).find(
      (item: Account): boolean => item.id === calendar?.accountId,
    );
    const provider: CalendarProvider | undefined =
      account === undefined ? undefined : this.deps.providers.get(account.provider);
    return calendar === undefined || account === undefined || provider === undefined
      ? undefined
      : [calendar, account, provider];
  }

  /**
   * Fetches a span beyond the usual window the user went to (last spring, or a booking 18 months
   * out), once per day at most, and keeps what came. Subscriptions are fetched whole already.
   * @param span The span the user is looking at.
   * @returns Returns when every calendar's part of it is in.
   */
  public async ensureRange(span: SyncWindow): Promise<void> {
    const usual: SyncWindow = this.window();
    if (span.start >= usual.start && span.end <= usual.end) {
      return;
    }
    const since: number = this.deps.clock.now() - day;
    let fetched: number = 0;
    const accounts: ReadonlyArray<Account> = await this.deps.accounts.list();
    for (const calendar of await this.deps.calendars.list()) {
      const account: Account | undefined = accounts.find((item: Account): boolean => item.id === calendar.accountId);
      const provider: CalendarProvider | undefined =
        account === undefined ? undefined : this.deps.providers.get(account.provider);
      if (account === undefined || provider === undefined) {
        continue;
      }
      const outside: ReadonlyArray<SyncWindow> = [
        { start: span.start, end: Math.min(span.end, usual.start) },
        { start: Math.max(span.start, usual.end), end: span.end },
      ].filter((part: SyncWindow): boolean => part.end > part.start);
      for (const part of outside) {
        for (const gap of await this.deps.fetchedRanges.missing(calendar.id, part, since)) {
          try {
            const result: RemoteFetchResult = await provider.fetchRange(account, calendar, gap);
            await this.reconcileEvents(calendar, result.events, gap, false);
            await this.deps.fetchedRanges.add(calendar.id, gap, this.deps.clock.now());
            fetched++;
          } catch (error: unknown) {
            this.deps.logger.warn('calendar', `Could not fetch more of ${calendar.name}.`, error);
          }
        }
      }
    }
    // Only news: the windows fetch the range again on it, which must not start another fetch.
    if (fetched > 0) {
      this.deps.changed('range');
    }
  }

  /**
   * Asks the accounts' servers for events with the words typed, beyond the window kept on this
   * computer (up to ten years either way), in the calendars switched on. Nothing found is kept;
   * what this computer already has is left out, as its own search finds it. An account that is
   * offline, refuses, or takes too long is passed over quietly. A newer search makes an older one
   * answer nothing.
   * @param text What the user typed.
   * @returns Returns the events found, each with an id of its own that names nothing stored.
   */
  public async searchAccounts(text: string): Promise<ReadonlyArray<EventRecord>> {
    const ticket: number = ++this.searches;
    const words: ReadonlyArray<string> = searchWordsOf(text);
    if (words.length === 0) {
      return [];
    }
    const now: number = this.deps.clock.now();
    const usual: SyncWindow = this.window();
    const search: RemoteSearch = {
      words,
      spans: [
        { start: now - searchReach, end: usual.start },
        { start: usual.end, end: now + searchReach },
      ],
      limit: searchLimit,
    };
    const accounts: ReadonlyArray<Account> = await this.deps.accounts.list();
    const calendars: ReadonlyArray<CalendarRecord> = (await this.deps.calendars.list()).filter(
      (calendar: CalendarRecord): boolean => calendar.isVisible,
    );
    const found: ReadonlyArray<ReadonlyArray<EventRecord>> = await Promise.all(
      calendars.map(async (calendar: CalendarRecord): Promise<ReadonlyArray<EventRecord>> => {
        const account: Account | undefined = accounts.find((item: Account): boolean => item.id === calendar.accountId);
        const provider: CalendarProvider | undefined =
          account === undefined ? undefined : this.deps.providers.get(account.provider);
        if (account === undefined || provider === undefined || ticket !== this.searches) {
          return [];
        }
        try {
          return await this.searchCalendar(account, provider, calendar, search);
        } catch (error: unknown) {
          this.deps.logger.warn('calendar', `Could not search ${calendar.name} on its server.`, error);
          return [];
        }
      }),
    );
    return ticket === this.searches ? found.flat() : [];
  }

  /** The span of time kept in the cache: two months back and a year ahead. */
  public window(): SyncWindow {
    const now: number = this.deps.clock.now();
    return { start: now - 60 * day, end: now + 365 * day };
  }

  private async searchCalendar(
    account: Account,
    provider: CalendarProvider,
    calendar: CalendarRecord,
    search: RemoteSearch,
  ): Promise<ReadonlyArray<EventRecord>> {
    const remote: ReadonlyArray<RemoteEvent> = await this.withinTime(
      provider.searchEvents(account, calendar, search),
      [],
    );
    const known: ReadonlySet<string> = await this.deps.events.knownKeys(calendar.id, [
      ...new Set<string>(
        remote.flatMap((event: RemoteEvent): ReadonlyArray<string> => [
          event.remoteId,
          event.data.uid,
          ...(event.seriesRemoteId === undefined ? [] : [event.seriesRemoteId]),
        ]),
      ),
    ]);
    const now: number = this.deps.clock.now();
    return remote
      .filter(
        (event: RemoteEvent): boolean =>
          !known.has(event.remoteId) &&
          !known.has(event.data.uid) &&
          (event.seriesRemoteId === undefined || !known.has(event.seriesRemoteId)),
      )
      .map((event: RemoteEvent): EventRecord => toEventRecord(event, calendar, this.deps.ids.eventId(), now))
      .filter((record: EventRecord): boolean => matchesSearchWords(record.event, search.words));
  }

  /** What some work answers, or the fallback when it takes longer than a search waits. */
  private async withinTime<T>(work: Promise<T>, fallback: T): Promise<T> {
    const timers: Array<CancelTask> = [];
    const late: Promise<T> = new Promise<T>((resolve: (value: T) => void): void => {
      timers.push(
        this.deps.scheduler.after(searchTimeout, (): void => {
          resolve(fallback);
        }),
      );
    });
    try {
      return await Promise.race([work, late]);
    } finally {
      for (const cancel of timers) {
        cancel();
      }
    }
  }

  private schedule(delay: number): void {
    if (this.isStopped) {
      return;
    }
    this.cancelTimer?.();
    this.cancelTimer = this.deps.scheduler.after(delay, (): void => {
      void this.syncNow().finally((): void => {
        this.schedule(interval * (0.85 + this.deps.random() * 0.3));
      });
    });
  }

  private async runLoop(): Promise<void> {
    let handled: number;
    do {
      handled = this.requests;
      try {
        await this.run();
      } catch (error: unknown) {
        this.deps.logger.error('calendar', 'The calendar sync failed.', error);
      }
    } while (this.requests !== handled && !this.isStopped);
  }

  private async run(): Promise<void> {
    this.runNotes.length = 0;
    this.lastRunStartedAt = this.deps.clock.now();
    const accounts: ReadonlyArray<Account> = await this.deps.accounts.list();
    this.connectedAccounts = accounts.length;
    if (this.deps.accounts.isAvailable) {
      // Calendars of an account that is no longer connected (removed while Orbit was not running
      // this part, or before removal cleared them) are not kept.
      for (const calendar of await this.deps.calendars.list()) {
        if (
          calendar.accountId !== undefined &&
          !accounts.some((account: Account): boolean => account.id === calendar.accountId)
        ) {
          await this.deps.calendars.delete(calendar.id);
        }
      }
    }
    const messages: Array<string> = [];
    for (const account of accounts) {
      const provider: CalendarProvider | undefined = this.deps.providers.get(account.provider);
      if (provider === undefined) {
        continue;
      }
      try {
        await this.syncAccount(account, provider);
      } catch (error: unknown) {
        this.deps.logger.warn('calendar', `Could not sync the calendars of ${account.email}.`, error);
        messages.push(`${account.email}: ${messageOf(error)}`);
        await this.markAccountFailed(account, messageOf(error));
      }
    }
    for (const calendar of await this.deps.calendars.list()) {
      if (calendar.source === CalendarSourceKind.Subscribed) {
        await this.pullSubscription(calendar, false);
      }
    }
    this.lastSyncedAt = new Date(this.deps.clock.now()).toISOString();
    const pending: number = await this.deps.outbox.count();
    const waiting: string | undefined =
      pending > 0 ? `${String(pending)} change${pending === 1 ? '' : 's'} waiting to be sent.` : undefined;
    this.message = messages[0] ?? this.runNotes[0] ?? waiting;
    this.deps.changed('sync');
  }

  private async syncAccount(account: Account, provider: CalendarProvider): Promise<void> {
    const remote: ReadonlyArray<RemoteCalendar> = await provider.listCalendars(account);
    const calendars: ReadonlyArray<CalendarRecord> = await this.reconcileCalendars(account, provider, remote);
    const seenCategories: Set<string> = new Set<string>();
    for (const calendar of calendars) {
      try {
        await this.push(account, provider, calendar);
        await this.pull(account, provider, calendar, seenCategories);
        await this.deps.calendars.save({
          ...((await this.deps.calendars.get(calendar.id)) ?? calendar),
          lastSyncedAt: new Date(this.deps.clock.now()).toISOString(),
          syncError: undefined,
        });
      } catch (error: unknown) {
        if (error instanceof AccountSignInRequiredError || error instanceof CalendarAuthError) {
          throw error;
        }
        this.deps.logger.warn('calendar', `Could not sync ${calendar.name}.`, error);
        await this.deps.calendars.save({
          ...((await this.deps.calendars.get(calendar.id)) ?? calendar),
          syncError: messageOf(error),
        });
      }
    }
    await this.refreshCategories(account, provider, seenCategories);
  }

  /**
   * Asks the account for its category list again when it is due (see isCategoryRefreshDue). A
   * failure leaves the list kept and the calendars synced: colours are never worth an error.
   */
  private async refreshCategories(
    account: Account,
    provider: CalendarProvider,
    seen: ReadonlySet<string>,
  ): Promise<void> {
    // Categories seen since the last refresh are kept between runs: a later run may fetch only
    // what changed, so one seen too soon to refresh for would otherwise be forgotten.
    const pending: Set<string> = this.seenCategories.get(account.id) ?? new Set<string>();
    for (const name of seen) {
      pending.add(name);
    }
    this.seenCategories.set(account.id, pending);
    try {
      const stored: StoredCategoryList | undefined = await this.deps.categories.get(account.id);
      const now: number = this.deps.clock.now();
      if (!isCategoryRefreshDue(stored, pending, now)) {
        return;
      }
      this.seenCategories.delete(account.id);
      const fetched: RemoteCategoryList | undefined = await provider.fetchCategories(account);
      if (fetched === undefined) {
        return;
      }
      if (fetched.outcome === CategoryListOutcome.Refused) {
        this.deps.logger.warn(
          'calendar',
          `${account.email} refused Orbit its category list; colours use the calendar's.`,
        );
      }
      await this.deps.categories.save(account.id, { ...fetched, fetchedAt: now });
    } catch (error: unknown) {
      this.deps.logger.warn('calendar', `Could not fetch the categories of ${account.email}.`, error);
    }
  }

  private async reconcileCalendars(
    account: Account,
    provider: CalendarProvider,
    remote: ReadonlyArray<RemoteCalendar>,
  ): Promise<ReadonlyArray<CalendarRecord>> {
    const all: ReadonlyArray<CalendarRecord> = await this.deps.calendars.list();
    const existing: ReadonlyArray<CalendarRecord> = all.filter(
      (calendar: CalendarRecord): boolean => calendar.accountId === account.id,
    );
    const kept: Array<CalendarRecord> = [];
    let index: number = all.length;
    for (const item of remote) {
      const match: CalendarRecord | undefined = existing.find(
        (calendar: CalendarRecord): boolean => calendar.remoteId === item.remoteId,
      );
      // The user's own name, colour and visibility win once a calendar is in Orbit.
      const record: CalendarRecord =
        match === undefined
          ? {
              id: this.deps.ids.calendarId(),
              source: provider.source,
              accountId: account.id,
              remoteId: item.remoteId,
              name: item.name,
              color: item.color ?? colors[index % colors.length] ?? CalendarColor.Blue,
              isVisible: true,
              isReadOnly: item.isReadOnly,
              sortOrder: index,
            }
          : { ...match, isReadOnly: item.isReadOnly };
      index++;
      await this.deps.calendars.save(record);
      kept.push(record);
    }
    for (const calendar of existing) {
      if (!remote.some((item: RemoteCalendar): boolean => item.remoteId === calendar.remoteId)) {
        await this.deps.calendars.delete(calendar.id);
      }
    }
    return kept;
  }

  private async push(account: Account, provider: CalendarProvider, calendar: CalendarRecord): Promise<void> {
    for (const entry of await this.deps.outbox.forCalendar(calendar.id)) {
      try {
        await this.pushEntry(account, provider, calendar, entry);
        await this.deps.outbox.remove(entry.id);
        await this.deps.unsent.removeFailed(entry.eventId);
      } catch (error: unknown) {
        if (error instanceof CalendarConflictError) {
          // The server's copy is newer: it shows, and the user's version waits for them to choose.
          this.deps.logger.warn('calendar', `A change to ${calendar.name} conflicted with the server's copy.`, error);
          this.runNotes.push('An event changed elsewhere while you edited it. Choose which version to keep.');
          await this.setAside(entry, UnsentChangeKind.Conflict, 'It was changed elsewhere at the same time.');
          await this.markSynced(entry.eventId);
          continue;
        }
        if (
          error instanceof CalendarNetworkError ||
          error instanceof AccountSignInRequiredError ||
          error instanceof CalendarAuthError
        ) {
          // Keep the order of changes: try again on the next sync.
          await this.deps.outbox.recordFailure(entry.id, messageOf(error));
          throw error;
        }
        await this.deps.outbox.recordFailure(entry.id, messageOf(error));
        // A file that is gone, or an event the account never got, won't come right by trying again.
        if (entry.attempts + 1 >= maximumAttempts || error instanceof EventFileError) {
          // The user's version stays showing, marked as not saved, until they try again or discard it.
          this.deps.logger.error('calendar', `Gave up sending a change to ${calendar.name}.`, error);
          this.runNotes.push(`A change to ${calendar.name} could not be saved to your account.`);
          await this.setAside(entry, UnsentChangeKind.Failed, messageOf(error));
        }
      }
    }
  }

  private async pushEntry(
    account: Account,
    provider: CalendarProvider,
    calendar: CalendarRecord,
    entry: OutboxEntry,
  ): Promise<void> {
    if (entry.operation === OutboxOperation.Delete) {
      if (entry.payload.remoteId !== undefined || entry.payload.seriesRemoteId !== undefined) {
        await provider.delete(account, calendar, {
          remoteId: entry.payload.remoteId ?? entry.payload.seriesRemoteId ?? '',
          etag: entry.payload.etag,
          seriesRemoteId: entry.payload.seriesRemoteId,
          scope: entry.payload.scope ?? EditScope.Series,
          notifyAttendees: entry.payload.notifyAttendees,
        });
      }
      return;
    }
    if (entry.operation === OutboxOperation.EndSeries) {
      if (entry.payload.seriesRemoteId !== undefined && entry.payload.originalStart !== undefined) {
        await provider.endSeries(account, calendar, {
          seriesRemoteId: entry.payload.seriesRemoteId,
          before: entry.payload.originalStart,
        });
      }
      return;
    }
    const record: EventRecord | undefined = await this.deps.events.get(entry.eventId);
    if (record === undefined) {
      if (entry.payload.file !== undefined) {
        await this.deps.files.remove(entry.payload.file.id);
      }
      return;
    }
    if (entry.operation === OutboxOperation.AddAttachment || entry.operation === OutboxOperation.RemoveAttachment) {
      await this.pushAttachment(account, provider, calendar, record, entry);
      return;
    }
    const series: ReadonlyArray<EventRecord> = record.event.isSeriesInstance
      ? [record]
      : await this.deps.events.series(calendar.id, record.event.uid);
    if (entry.operation === OutboxOperation.Respond) {
      const response: InvitationResponse | undefined = entry.payload.response;
      if (response === undefined) {
        return;
      }
      const result: RemoteWriteResult | undefined = await provider.respond(account, calendar, {
        record,
        series,
        response,
        comment: entry.payload.comment,
        proposedStart: entry.payload.proposedStart,
        proposedEnd: entry.payload.proposedEnd,
        ownEmails: await this.deps.accounts.ownEmails(),
      });
      await this.applyResult(series, result);
      return;
    }
    const result: RemoteWriteResult = await provider.save(account, calendar, {
      event: record.event,
      series,
      remoteId: record.remoteId,
      etag: record.etag,
      seriesRemoteId: record.seriesRemoteId,
      rawIcs: record.rawIcs,
      scope: entry.payload.scope ?? EditScope.Series,
      originalStart: entry.payload.originalStart,
      repeat: entry.payload.repeat,
      fields: entry.payload.fields,
      addVideoCall: entry.payload.addVideoCall,
      notifyAttendees: entry.payload.notifyAttendees,
    });
    await this.applyResult(
      record.event.isSeriesInstance ||
        calendar.source === CalendarSourceKind.Microsoft ||
        calendar.source === CalendarSourceKind.Google
        ? [record]
        : series,
      result,
    );
  }

  /**
   * Adds a file to an Outlook event, or removes one, once the event is on the account: the series
   * for an occurrence changed with "all events". The file kept for it goes once it has been sent.
   */
  private async pushAttachment(
    account: Account,
    provider: CalendarProvider,
    calendar: CalendarRecord,
    record: EventRecord,
    entry: OutboxEntry,
  ): Promise<void> {
    const isSeries: boolean = entry.payload.scope === EditScope.Series && record.seriesRemoteId !== undefined;
    const remoteId: string | undefined = isSeries ? record.seriesRemoteId : record.remoteId;
    if (remoteId === undefined) {
      throw new EventFileError('The event isn’t on the account yet, so its files can’t be sent.');
    }
    const { file, removal }: OutboxPayload = entry.payload;
    if (entry.operation === OutboxOperation.RemoveAttachment) {
      if (removal !== undefined) {
        await provider.removeAttachment(account, calendar, { remoteId, isSeries }, removal);
      }
      return;
    }
    if (file === undefined) {
      return;
    }
    await provider.addAttachment(
      account,
      calendar,
      { remoteId, isSeries },
      {
        name: file.name,
        contentType: file.contentType,
        size: file.size,
        read: async (offset: number, length: number): Promise<Uint8Array> =>
          this.deps.files.read(file.id, offset, length),
      },
    );
    await this.deps.files.remove(file.id);
  }

  private async applyResult(records: ReadonlyArray<EventRecord>, result: RemoteWriteResult | undefined): Promise<void> {
    await this.deps.events.saveAll(
      records.map((record: EventRecord): EventRecord => ({
        ...record,
        remoteId: result?.remoteId ?? record.remoteId,
        etag: result === undefined ? record.etag : result.etag,
        rawIcs: result?.rawIcs ?? record.rawIcs,
        // A Teams or Meet link the server just made shows at once, with its Join button.
        event:
          result?.onlineMeetingUrl === undefined || result.onlineMeetingUrl === ''
            ? record.event
            : { ...record.event, onlineMeetingUrl: result.onlineMeetingUrl },
        syncState: SyncState.Synced,
      })),
    );
    if (result?.onlineMeetingUrl !== undefined && result.onlineMeetingUrl !== '') {
      this.deps.changed('event');
    }
  }

  /** Moves a change from the outbox to the changes waiting on the user, with their version. */
  private async setAside(entry: OutboxEntry, kind: UnsentChangeKind, message: string): Promise<void> {
    const record: EventRecord | undefined = await this.deps.events.get(entry.eventId);
    await this.deps.unsent.add({
      kind,
      calendarId: entry.calendarId,
      eventId: entry.eventId,
      operation: entry.operation,
      payload: entry.payload,
      event: entry.operation === OutboxOperation.Delete ? undefined : record?.event,
      message,
    });
    await this.deps.outbox.remove(entry.id);
    this.deps.changed('unsent');
  }

  private async markSynced(eventId: CalendarEventId): Promise<void> {
    const record: EventRecord | undefined = await this.deps.events.get(eventId);
    if (record !== undefined) {
      await this.deps.events.save({ ...record, syncState: SyncState.Synced });
    }
  }

  private async pull(
    account: Account,
    provider: CalendarProvider,
    calendar: CalendarRecord,
    seenCategories: Set<string>,
  ): Promise<void> {
    const window: SyncWindow = this.window();
    const result: RemoteFetchResult = await provider.fetchEvents(account, calendar, window);
    for (const event of result.events) {
      for (const name of event.data.categories ?? []) {
        seenCategories.add(name.toLowerCase());
      }
    }
    if (result.isIncremental === true) {
      await this.applyChanges(calendar, result.events, result.removedRemoteIds ?? [], result.replacedRemoteIds ?? []);
    } else if (!result.isUnchanged) {
      await this.reconcileEvents(calendar, result.events, window, false);
    }
    await this.deps.calendars.save({
      ...((await this.deps.calendars.get(calendar.id)) ?? calendar),
      syncToken: result.syncToken,
    });
  }

  private async pullSubscription(calendar: CalendarRecord, isForced: boolean): Promise<void> {
    const last: number = calendar.lastSyncedAt === undefined ? 0 : Date.parse(calendar.lastSyncedAt);
    if (!isForced && this.deps.clock.now() - last < subscriptionInterval) {
      return;
    }
    try {
      const result: SubscriptionFetchResult = await this.deps.subscriptions.fetch(
        calendar.remoteId ?? '',
        isForced ? undefined : calendar.syncToken,
      );
      if (!result.isUnchanged && result.calendar !== undefined) {
        const events: ReadonlyArray<RemoteEvent> = result.calendar.events
          .filter((data: IcsEventData): boolean => !data.isCancelled)
          .map((data: IcsEventData): RemoteEvent => ({
            remoteId: `${data.uid}\u0000${data.recurrenceId ?? ''}`,
            data: { ...data, isInvitation: false, myResponse: ResponseStatus.None, attendees: [] },
            isSeriesInstance: false,
          }));
        await this.reconcileEvents(calendar, events, this.window(), true);
      }
      await this.deps.calendars.save({
        ...calendar,
        syncToken: result.etag,
        lastSyncedAt: new Date(this.deps.clock.now()).toISOString(),
        syncError: undefined,
      });
    } catch (error: unknown) {
      this.deps.logger.warn('calendar', `Could not fetch the subscription ${calendar.name}.`, error);
      await this.deps.calendars.save({ ...calendar, syncError: messageOf(error) });
      if (isForced) {
        throw error;
      }
    }
  }

  private async reconcileEvents(
    calendar: CalendarRecord,
    remote: ReadonlyArray<RemoteEvent>,
    window: SyncWindow,
    isWholeCalendar: boolean,
  ): Promise<void> {
    const existing: ReadonlyArray<EventRecord> = await this.deps.events.inCalendar(calendar.id);
    const keyOf: (remoteId: string | undefined, recurrenceId: string | undefined) => string = (
      remoteId: string | undefined,
      recurrenceId: string | undefined,
    ): string => `${remoteId ?? ''}\u0001${recurrenceId ?? ''}`;
    const byKey: Map<string, EventRecord> = new Map<string, EventRecord>(
      existing.map((record: EventRecord): [string, EventRecord] => [
        keyOf(record.remoteId, record.event.recurrenceId),
        record,
      ]),
    );
    const now: number = this.deps.clock.now();
    const seen: Set<string> = new Set<string>();
    const adopted: AdoptedExceptions = await this.adoptExceptions(calendar, existing, remote);
    const saved: Array<EventRecord> = [...adopted.saved];
    const invitations: Array<CalendarEvent> = [];
    for (const item of remote) {
      const key: string = keyOf(item.remoteId, item.data.recurrenceId);
      seen.add(key);
      const match: EventRecord | undefined = byKey.get(key);
      if (adopted.skipped.has(item.remoteId)) {
        continue;
      }
      if (match?.syncState === SyncState.Pending) {
        // Orbit's change has not reached the server yet; it is sent before the next pull.
        continue;
      }
      const record: EventRecord = toEventRecord(item, calendar, match?.event.id ?? this.deps.ids.eventId(), now);
      saved.push(record);
      if (record.event.isInvitation && record.event.myResponse === ResponseStatus.NeedsAction) {
        invitations.push(record.event);
      }
    }
    const removed: ReadonlyArray<CalendarEventId> = existing
      .filter((record: EventRecord): boolean => {
        if (record.syncState === SyncState.Pending || seen.has(keyOf(record.remoteId, record.event.recurrenceId))) {
          return false;
        }
        if (isWholeCalendar) {
          return true;
        }
        if (record.remoteId === undefined) {
          return false;
        }
        // Only what the server was asked about can be known to be gone: an event in the window, or
        // a series that reaches it.
        const start: number = Date.parse(record.event.start);
        const end: number = Date.parse(record.event.end);
        if (record.event.recurrence !== undefined) {
          const seriesEnd: number = seriesEndOf(record.event) ?? Number.POSITIVE_INFINITY;
          return Number.isNaN(start) || (start < window.end && seriesEnd > window.start);
        }
        return Number.isNaN(start) || (start < window.end && end > window.start);
      })
      .map((record: EventRecord): CalendarEventId => record.event.id);
    await this.deps.events.saveAll(saved, removed);
    for (const invitation of invitations) {
      await this.announce(invitation);
    }
  }

  /** Applies only what changed on the server, leaving everything else in the cache as it is. */
  private async applyChanges(
    calendar: CalendarRecord,
    changed: ReadonlyArray<RemoteEvent>,
    removedRemoteIds: ReadonlyArray<string>,
    replacedRemoteIds: ReadonlyArray<string> = [],
  ): Promise<void> {
    const existing: ReadonlyArray<EventRecord> = await this.deps.events.inCalendar(calendar.id);
    // An object may hold several rows (a CalDAV series and its changed occurrences), told apart by
    // the occurrence each replaces.
    const keyOf: (remoteId: string, recurrenceId: string | undefined) => string = (
      remoteId: string,
      recurrenceId: string | undefined,
    ): string => `${remoteId}\u0001${recurrenceId ?? ''}`;
    const byKey: Map<string, EventRecord> = new Map<string, EventRecord>(
      existing.flatMap((record: EventRecord): ReadonlyArray<[string, EventRecord]> =>
        record.remoteId === undefined ? [] : [[keyOf(record.remoteId, record.event.recurrenceId), record]],
      ),
    );
    const seen: Set<string> = new Set<string>();
    const now: number = this.deps.clock.now();
    const adopted: AdoptedExceptions = await this.adoptExceptions(calendar, existing, changed);
    const saved: Array<EventRecord> = [...adopted.saved];
    const invitations: Array<CalendarEvent> = [];
    for (const item of changed) {
      const key: string = keyOf(item.remoteId, item.data.recurrenceId);
      seen.add(key);
      const match: EventRecord | undefined = byKey.get(key);
      if (adopted.skipped.has(item.remoteId)) {
        continue;
      }
      if (match?.syncState === SyncState.Pending) {
        continue;
      }
      const record: EventRecord = toEventRecord(item, calendar, match?.event.id ?? this.deps.ids.eventId(), now);
      saved.push(record);
      if (record.event.isInvitation && record.event.myResponse === ResponseStatus.NeedsAction) {
        invitations.push(record.event);
      }
    }
    const gone: ReadonlySet<string> = new Set<string>(removedRemoteIds);
    const replaced: ReadonlySet<string> = new Set<string>(replacedRemoteIds);
    const removed: Array<CalendarEventId> = existing
      .filter(
        (record: EventRecord): boolean =>
          record.remoteId !== undefined &&
          record.syncState !== SyncState.Pending &&
          (gone.has(record.remoteId) ||
            (replaced.has(record.remoteId) && !seen.has(keyOf(record.remoteId, record.event.recurrenceId)))),
      )
      .map((record: EventRecord): CalendarEventId => record.event.id);
    removed.push(
      ...this.replacedSeries(existing, changed).filter((id: CalendarEventId): boolean => !adopted.adopted.has(id)),
    );
    if (saved.length > 0 || removed.length > 0) {
      await this.deps.events.saveAll(saved, removed);
    }
    for (const invitation of invitations) {
      await this.announce(invitation);
    }
  }

  /**
   * A series Orbit made reaches Outlook or Google as its pattern alone. Once the provider lists the
   * occurrences it expanded, the dates the user deleted meanwhile are deleted there too, and the
   * occurrences the user changed are sent as changes to the provider's own occurrences, so none is
   * left waiting for ever.
   */
  private async adoptExceptions(
    calendar: CalendarRecord,
    existing: ReadonlyArray<EventRecord>,
    remote: ReadonlyArray<RemoteEvent>,
  ): Promise<AdoptedExceptions> {
    const skipped: Set<string> = new Set<string>();
    const saved: Array<EventRecord> = [];
    const adopted: Set<CalendarEventId> = new Set<CalendarEventId>();
    const masters: ReadonlyArray<EventRecord> = existing.filter(
      (record: EventRecord): boolean =>
        !record.event.isSeriesInstance &&
        record.event.recurrence !== undefined &&
        record.event.recurrenceId === undefined &&
        record.remoteId !== undefined &&
        record.syncState === SyncState.Synced,
    );
    for (const master of masters) {
      const occurrences: ReadonlyArray<RemoteEvent> = remote.filter(
        (item: RemoteEvent): boolean => item.isSeriesInstance && item.seriesRemoteId === master.remoteId,
      );
      if (occurrences.length === 0) {
        continue;
      }
      const at: (start: string) => RemoteEvent | undefined = (start: string): RemoteEvent | undefined =>
        occurrences.find((item: RemoteEvent): boolean => sameInstant(item.data.start, start));
      for (const date of master.event.exceptionDates) {
        const occurrence: RemoteEvent | undefined = at(date);
        if (occurrence !== undefined && !skipped.has(occurrence.remoteId)) {
          skipped.add(occurrence.remoteId);
          await this.deps.outbox.add(calendar.id, master.event.id, OutboxOperation.Delete, {
            remoteId: occurrence.remoteId,
            etag: occurrence.etag,
            seriesRemoteId: occurrence.seriesRemoteId,
            uid: master.event.uid,
            scope: EditScope.Occurrence,
          });
        }
      }
      const overrides: ReadonlyArray<EventRecord> = existing.filter(
        (record: EventRecord): boolean =>
          record.event.uid === master.event.uid &&
          record.event.recurrenceId !== undefined &&
          !record.event.isSeriesInstance,
      );
      for (const override of overrides) {
        const occurrence: RemoteEvent | undefined = at(override.event.recurrenceId ?? '');
        if (occurrence === undefined || skipped.has(occurrence.remoteId)) {
          continue;
        }
        skipped.add(occurrence.remoteId);
        adopted.add(override.event.id);
        saved.push({
          event: { ...override.event, recurrenceId: undefined, isSeriesInstance: true },
          remoteId: occurrence.remoteId,
          etag: occurrence.etag,
          seriesRemoteId: occurrence.seriesRemoteId,
          syncState: SyncState.Pending,
        });
        await this.deps.outbox.add(calendar.id, override.event.id, OutboxOperation.Update, {
          scope: EditScope.Occurrence,
        });
      }
    }
    if (skipped.size > 0) {
      // What was just queued goes in another run straight after this one.
      this.requests++;
    }
    return { skipped, saved, adopted };
  }

  /**
   * Orbit's own copy of a series it just sent (one row with the rule, and its changed
   * occurrences), once the provider lists the occurrences it expanded itself: they are the same
   * series, so the server's replaces Orbit's rather than showing beside it.
   */
  private replacedSeries(
    existing: ReadonlyArray<EventRecord>,
    changed: ReadonlyArray<RemoteEvent>,
  ): ReadonlyArray<CalendarEventId> {
    const expanded: ReadonlySet<string> = new Set<string>(
      changed.flatMap((item: RemoteEvent): ReadonlyArray<string> =>
        item.isSeriesInstance && item.seriesRemoteId !== undefined ? [item.seriesRemoteId] : [],
      ),
    );
    const masters: ReadonlyArray<EventRecord> = existing.filter(
      (record: EventRecord): boolean =>
        !record.event.isSeriesInstance &&
        record.remoteId !== undefined &&
        expanded.has(record.remoteId) &&
        record.syncState === SyncState.Synced,
    );
    const uids: ReadonlySet<string> = new Set<string>(masters.map((record: EventRecord): string => record.event.uid));
    return existing
      .filter(
        (record: EventRecord): boolean =>
          masters.includes(record) ||
          (!record.event.isSeriesInstance && record.event.recurrenceId !== undefined && uids.has(record.event.uid)),
      )
      .map((record: EventRecord): CalendarEventId => record.event.id);
  }

  private async announce(invitation: CalendarEvent): Promise<void> {
    if (!(await this.deps.notices.markInvitationSeen(invitation.uid))) {
      return;
    }
    this.deps.post({
      part: OrbitPartName.Calendar,
      kind: 'calendar.invitation-received',
      subjectKey: invitation.uid,
      summary: `Invitation: ${invitation.title}${invitation.organizer === undefined ? '' : ` from ${invitation.organizer.name || invitation.organizer.email}`}`,
      details: {
        eventId: invitation.id,
        calendarId: invitation.calendarId,
        title: invitation.title,
        start: invitation.start,
        end: invitation.end,
        organizer: invitation.organizer?.email ?? '',
        location: invitation.location,
      },
      occurredAt: new Date(this.deps.clock.now()).toISOString(),
    });
  }

  private async markAccountFailed(account: Account, message: string): Promise<void> {
    for (const calendar of await this.deps.calendars.list()) {
      if (calendar.accountId === account.id) {
        await this.deps.calendars.save({ ...calendar, syncError: message });
      }
    }
  }
}
