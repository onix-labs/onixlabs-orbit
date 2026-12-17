import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  type InputSignal,
  type InputSignalWithTransform,
  output,
  type OutputEmitterRef,
  type Signal,
} from '@angular/core';
import { EmptyState } from '@pebble/components/empty-state/empty-state';
import { Icon } from '@pebble/components/icon/icon';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { SearchEventsResult } from '@shared/calendar/requests/search-events-result';

import { calendarColorClass } from '../../calendar-color-class';
import { formatDate } from '../../layout/format-date';
import { formatOccurrenceTime } from '../../layout/format-occurrence-time';
import { occurrenceDay } from '../../layout/occurrence-day';
import type { SearchEntry } from './search-entry';
import type { SearchSection } from './search-section';

/**
 * What a search of the calendar found, in place of the view: the events to come, earliest first,
 * then those that have been, latest first. Choosing one opens it.
 */
@Component({
  selector: 'app-search-results',
  imports: [EmptyState, Icon],
  templateUrl: './search-results.html',
  styleUrl: './search-results.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchResults {
  public readonly result: InputSignal<SearchEventsResult> = input.required<SearchEventsResult>();
  public readonly timeZone: InputSignal<string> = input.required<string>();
  public readonly isSearching: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });
  /** True while the accounts' servers are asked for events beyond those kept on this computer. */
  public readonly isSearchingAccounts: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });
  public readonly error: InputSignal<string | undefined> = input<string | undefined>(undefined);
  public readonly open: OutputEmitterRef<CalendarOccurrence> = output<CalendarOccurrence>();

  protected readonly sections: Signal<ReadonlyArray<SearchSection>> = computed<ReadonlyArray<SearchSection>>(
    (): ReadonlyArray<SearchSection> =>
      [
        { key: 'upcoming', heading: 'Coming up', entries: this.entriesOf(this.result().upcoming) },
        { key: 'past', heading: 'Earlier', entries: this.entriesOf(this.result().past) },
      ].filter((section: SearchSection): boolean => section.entries.length > 0),
  );

  private entriesOf(occurrences: ReadonlyArray<CalendarOccurrence>): ReadonlyArray<SearchEntry> {
    const zone: string = this.timeZone();
    return occurrences.map((occurrence: CalendarOccurrence): SearchEntry => ({
      key: `${occurrence.eventId}|${occurrence.start}`,
      occurrence,
      date: formatDate(occurrenceDay(occurrence.start, zone), {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
      time: formatOccurrenceTime(occurrence, zone),
      colorClass: calendarColorClass('search-entry', occurrence.color),
    }));
  }
}
