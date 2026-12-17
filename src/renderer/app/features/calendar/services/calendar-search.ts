import { computed, Injectable, signal, type Signal, type WritableSignal } from '@angular/core';
import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { SearchEventsResult } from '@shared/calendar/requests/search-events-result';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';

/** How long typing pauses before the search runs, so each key press doesn't ask. */
const searchDelay: number = 150;
const nothing: SearchEventsResult = { upcoming: [], past: [] };

function keyOf(occurrence: CalendarOccurrence): string {
  return `${occurrence.calendarId} ${occurrence.uid}`;
}

function startOf(occurrence: CalendarOccurrence): number {
  return Date.parse(occurrence.start);
}

/** What the accounts found beside what this computer found: each event once, in date order. */
function merged(local: SearchEventsResult, accounts: SearchEventsResult): SearchEventsResult {
  if (accounts.upcoming.length === 0 && accounts.past.length === 0) {
    return local;
  }
  const kept: ReadonlySet<string> = new Set<string>([...local.upcoming, ...local.past].map(keyOf));
  const upcoming: ReadonlyArray<CalendarOccurrence> = accounts.upcoming.filter(
    (occurrence: CalendarOccurrence): boolean => !kept.has(keyOf(occurrence)),
  );
  const past: ReadonlyArray<CalendarOccurrence> = accounts.past.filter(
    (occurrence: CalendarOccurrence): boolean => !kept.has(keyOf(occurrence)),
  );
  return {
    upcoming: [...local.upcoming, ...upcoming].sort(
      (left: CalendarOccurrence, right: CalendarOccurrence): number => startOf(left) - startOf(right),
    ),
    past: [...local.past, ...past].sort(
      (left: CalendarOccurrence, right: CalendarOccurrence): number => startOf(right) - startOf(left),
    ),
  };
}

/**
 * The calendar's search: what the user typed and what it found, asked again when events change
 * while it shows. The main process does the searching: first of the events kept on this computer,
 * then, once those show, of the accounts' servers for events beyond them.
 */
@Injectable()
export class CalendarSearch {
  public readonly query: WritableSignal<string> = signal<string>('');
  /** What this computer and the accounts found, together. */
  public readonly result: Signal<SearchEventsResult>;
  /** True from typing until the answer for the latest words is in. */
  public readonly isSearching: WritableSignal<boolean> = signal<boolean>(false);
  /** True while the accounts' servers are being asked, after this computer's answer shows. */
  public readonly isSearchingAccounts: WritableSignal<boolean> = signal<boolean>(false);
  /** Why the last search found nothing, when it failed rather than matched nothing. */
  public readonly error: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  /** Whether the search is showing in place of the calendar. */
  public readonly isActive: Signal<boolean> = computed<boolean>((): boolean => this.query().trim() !== '');

  private readonly localResult: WritableSignal<SearchEventsResult> = signal<SearchEventsResult>(nothing);
  private readonly accountResult: WritableSignal<SearchEventsResult> = signal<SearchEventsResult>(nothing);
  private readonly fromAccounts: Signal<ReadonlySet<CalendarEventId>> = computed<ReadonlySet<CalendarEventId>>(
    (): ReadonlySet<CalendarEventId> =>
      new Set<CalendarEventId>(
        [...this.accountResult().upcoming, ...this.accountResult().past].map(
          (occurrence: CalendarOccurrence): CalendarEventId => occurrence.eventId,
        ),
      ),
  );
  private request: number = 0;
  private timer: ReturnType<typeof setTimeout> | undefined = undefined;
  private isListening: boolean = false;
  /** The words the accounts were last asked about; a change to the calendar doesn't ask them again. */
  private accountText: string | undefined = undefined;

  public constructor(private readonly bridge: OrbitBridge) {
    this.result = computed<SearchEventsResult>((): SearchEventsResult =>
      merged(this.localResult(), this.accountResult()),
    );
  }

  /** Searches for what was typed, once typing pauses. */
  public search(text: string): void {
    if (text.trim() !== this.query().trim()) {
      this.accountResult.set(nothing);
      this.accountText = undefined;
    }
    this.query.set(text);
    clearTimeout(this.timer);
    this.listen();
    if (!this.isActive()) {
      this.request++;
      this.localResult.set(nothing);
      this.error.set(undefined);
      this.isSearching.set(false);
      this.isSearchingAccounts.set(false);
      return;
    }
    // A slower answer for words no longer there is dropped, so the state is the new words' own.
    this.request++;
    this.isSearching.set(true);
    this.isSearchingAccounts.set(false);
    this.timer = setTimeout((): void => {
      void this.run();
    }, searchDelay);
  }

  public clear(): void {
    this.search('');
  }

  /**
   * Whether a result came from an account's server rather than this computer: it names no event
   * kept here until its day is fetched.
   */
  public isFromAccount(occurrence: CalendarOccurrence): boolean {
    return this.fromAccounts().has(occurrence.eventId);
  }

  /** Asks for the current words now: this computer first, then the accounts. */
  public async run(): Promise<void> {
    const ticket: number = ++this.request;
    const text: string = this.query();
    if (text.trim() === '') {
      return;
    }
    try {
      const result: SearchEventsResult = await this.bridge.calendar.searchEvents({ text });
      if (ticket !== this.request) {
        return;
      }
      this.localResult.set(result);
      this.error.set(undefined);
    } catch {
      if (ticket === this.request) {
        this.localResult.set(nothing);
        this.error.set('Orbit could not search the calendar.');
        this.isSearching.set(false);
      }
      return;
    }
    this.isSearching.set(false);
    await this.searchAccounts(ticket, text);
  }

  private async searchAccounts(ticket: number, text: string): Promise<void> {
    if (this.accountText === text.trim()) {
      return;
    }
    this.isSearchingAccounts.set(true);
    try {
      const result: SearchEventsResult = await this.bridge.calendar.searchAccounts({ text });
      if (ticket === this.request) {
        this.accountResult.set(result);
        this.accountText = text.trim();
      }
    } catch {
      // Offline, or every account failed: what this computer found still shows.
    } finally {
      if (ticket === this.request) {
        this.isSearchingAccounts.set(false);
      }
    }
  }

  private listen(): void {
    if (this.isListening) {
      return;
    }
    this.isListening = true;
    this.bridge.calendar.onChanged((): void => {
      if (this.isActive()) {
        void this.run();
      }
    });
  }
}
