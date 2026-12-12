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
import { EmptyState } from '@pebble/components/empty-state/empty-state';
import { Icon } from '@pebble/components/icon/icon';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarTodo } from '@shared/calendar/models/calendar-todo';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import type { CivilDate } from '@shared/calendar/time/civil-date';

import { calendarColorClass } from '../../calendar-color-class';
import type { OccurrenceMenuRequest } from '../../editing/occurrence-menu-request';
import type { AgendaDay } from '../../layout/agenda-day';
import { agendaDays } from '../../layout/agenda-days';
import { formatOccurrenceTime } from '../../layout/format-occurrence-time';
import { showTodos } from '../../layout/show-todos';
import { TodoChip } from '../todo-chip/todo-chip';
import type { AgendaEntry } from './agenda-entry';
import type { AgendaSection } from './agenda-section';

const responses: ReadonlyMap<ResponseStatus, string> = new Map<ResponseStatus, string>([
  [ResponseStatus.NeedsAction, 'Not answered'],
  [ResponseStatus.Tentative, 'Maybe'],
  [ResponseStatus.Declined, 'Declined'],
]);

/**
 * The agenda: the coming days that have something on (events, and to-dos due while the calendar
 * shows them), as a list.
 */
@Component({
  selector: 'app-agenda-list',
  imports: [EmptyState, Icon, TodoChip],
  templateUrl: './agenda-list.html',
  styleUrl: './agenda-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AgendaList {
  public readonly days: InputSignal<ReadonlyArray<CivilDate>> = input.required<ReadonlyArray<CivilDate>>();
  public readonly today: InputSignal<CivilDate> = input.required<CivilDate>();
  public readonly occurrences: InputSignal<ReadonlyArray<CalendarOccurrence>> =
    input.required<ReadonlyArray<CalendarOccurrence>>();
  public readonly timeZone: InputSignal<string> = input.required<string>();
  public readonly todos: InputSignal<ReadonlyArray<CalendarTodo>> = input<ReadonlyArray<CalendarTodo>>([]);
  public readonly open: OutputEmitterRef<CalendarOccurrence> = output<CalendarOccurrence>();
  public readonly completeTodo: OutputEmitterRef<CalendarTodo> = output<CalendarTodo>();
  public readonly menu: OutputEmitterRef<OccurrenceMenuRequest> = output<OccurrenceMenuRequest>();

  protected readonly sections: Signal<ReadonlyArray<AgendaSection>> = computed<ReadonlyArray<AgendaSection>>(
    (): ReadonlyArray<AgendaSection> => {
      const zone: string = this.timeZone();
      return agendaDays(this.days(), this.today(), this.occurrences(), zone, this.todos()).map(
        (day: AgendaDay): AgendaSection => ({
          key: day.key,
          heading: day.isToday ? `Today · ${day.heading}` : day.heading,
          isToday: day.isToday,
          entries: day.occurrences.map((occurrence: CalendarOccurrence): AgendaEntry => ({
            key: `${occurrence.eventId}|${occurrence.start}`,
            occurrence,
            time: formatOccurrenceTime(occurrence, zone),
            colorClass: calendarColorClass('agenda-entry', occurrence.color),
            response: responses.get(occurrence.myResponse) ?? '',
          })),
          todos: showTodos(day.todos, zone),
        }),
      );
    },
  );

  protected showMenu(event: MouseEvent, occurrence: CalendarOccurrence): void {
    event.preventDefault();
    this.menu.emit({ occurrence, x: event.clientX, y: event.clientY });
  }
}
