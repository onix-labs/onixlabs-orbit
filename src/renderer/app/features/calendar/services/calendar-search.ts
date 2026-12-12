import { computed, Injectable, signal, type Signal, type WritableSignal } from '@angular/core';
import type { SearchEventsResult } from '@shared/calendar/requests/search-events-result';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';

/** How long typing pauses before the search runs, so each key press doesn't ask. */
const searchDelay: number = 150;
const nothing: SearchEventsResult = { upcoming: [], past: [] };

/**
 * The calendar's search: what the user typed and what it found, asked again when events change
 * while it shows. The main process does the searching.
 */
@Injectable()
export class CalendarSearch {
  public readonly query: WritableSignal<string> = signal<string>('');
  public readonly result: WritableSignal<SearchEventsResult> = signal<SearchEventsResult>(nothing);
  /** True from typing until the answer for the latest words is in. */
  public readonly isSearching: WritableSignal<boolean> = signal<boolean>(false);
  /** Why the last search found nothing, when it failed rather than matched nothing. */
  public readonly error: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  /** Whether the search is showing in place of the calendar. */
  public readonly isActive: Signal<boolean> = computed<boolean>((): boolean => this.query().trim() !== '');

  private request: number = 0;
  private timer: ReturnType<typeof setTimeout> | undefined = undefined;
  private isListening: boolean = false;

  public constructor(private readonly bridge: OrbitBridge) {}

  /** Searches for what was typed, once typing pauses. */
  public search(text: string): void {
    this.query.set(text);
    clearTimeout(this.timer);
    this.listen();
    if (!this.isActive()) {
      this.request++;
      this.result.set(nothing);
      this.error.set(undefined);
      this.isSearching.set(false);
      return;
    }
    this.isSearching.set(true);
    this.timer = setTimeout((): void => {
      void this.run();
    }, searchDelay);
  }

  public clear(): void {
    this.search('');
  }

  /** Asks for the current words now. */
  public async run(): Promise<void> {
    const ticket: number = ++this.request;
    const text: string = this.query();
    if (text.trim() === '') {
      return;
    }
    try {
      const result: SearchEventsResult = await this.bridge.calendar.searchEvents({ text });
      if (ticket === this.request) {
        this.result.set(result);
        this.error.set(undefined);
      }
    } catch {
      if (ticket === this.request) {
        this.result.set(nothing);
        this.error.set('Orbit could not search the calendar.');
      }
    } finally {
      if (ticket === this.request) {
        this.isSearching.set(false);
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
