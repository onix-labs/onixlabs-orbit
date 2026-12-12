import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
  type Signal,
} from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Icon } from '@pebble/components/icon/icon';
import { Tooltip } from '@pebble/components/tooltip/tooltip';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';

import { calendarColorClass } from '../../calendar-color-class';
import type { CalendarGroup } from './calendar-group';
import type { CalendarRow } from './calendar-row';

/**
 * The user's calendars, grouped by where they come from, each with its colour and a toggle to show
 * or hide it, and To-dos, which shows the to-dos due on the days shown.
 */
@Component({
  selector: 'app-calendar-list',
  imports: [Button, Icon, Tooltip],
  templateUrl: './calendar-list.html',
  styleUrl: './calendar-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CalendarList {
  public readonly calendars: InputSignal<ReadonlyArray<CalendarSummary>> =
    input.required<ReadonlyArray<CalendarSummary>>();
  /** Whether the to-dos due on the days shown appear among the events. */
  public readonly showsTodos: InputSignal<boolean> = input<boolean>(false);
  public readonly toggleCalendar: OutputEmitterRef<CalendarSummary> = output<CalendarSummary>();
  public readonly toggleTodos: OutputEmitterRef<void> = output();
  public readonly addCalendar: OutputEmitterRef<void> = output();
  public readonly editCalendar: OutputEmitterRef<CalendarSummary> = output<CalendarSummary>();
  public readonly exportCalendar: OutputEmitterRef<CalendarSummary> = output<CalendarSummary>();
  public readonly removeCalendar: OutputEmitterRef<CalendarSummary> = output<CalendarSummary>();

  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly groups: Signal<ReadonlyArray<CalendarGroup>> = computed<ReadonlyArray<CalendarGroup>>(
    (): ReadonlyArray<CalendarGroup> => {
      const groups: Map<string, Array<CalendarSummary>> = new Map<string, Array<CalendarSummary>>();
      for (const calendar of this.calendars()) {
        const key: string =
          calendar.source === CalendarSourceKind.Local
            ? 'Orbit'
            : calendar.source === CalendarSourceKind.Subscribed
              ? 'Subscriptions'
              : calendar.accountLabel;
        groups.set(key, [...(groups.get(key) ?? []), calendar]);
      }
      return [...groups].map(([heading, calendars]: [string, Array<CalendarSummary>]): CalendarGroup => ({
        key: heading,
        heading,
        error: calendars.find((calendar: CalendarSummary): boolean => calendar.syncError !== undefined)?.syncError,
        rows: calendars.map((calendar: CalendarSummary): CalendarRow => ({
          calendar,
          colorClass: calendarColorClass('calendar-row', calendar.color),
          toggleLabel: `${calendar.isVisible ? 'Hide' : 'Show'} ${calendar.name}`,
          canRemove: calendar.source === CalendarSourceKind.Local || calendar.source === CalendarSourceKind.Subscribed,
        })),
      }));
    },
  );
}
