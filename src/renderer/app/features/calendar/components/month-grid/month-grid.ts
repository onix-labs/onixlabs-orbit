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
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarTodo } from '@shared/calendar/models/calendar-todo';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import { eventTimeRange } from '@shared/calendar/recurrence/event-time-range';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import type { Weekday } from '@shared/calendar/time/weekday';

import { calendarColorClass } from '../../calendar-color-class';
import { formatDate } from '../../layout/format-date';
import { formatTime } from '../../layout/format-time';
import type { MonthCell } from '../../layout/month-cell';
import { monthWeeks } from '../../layout/month-weeks';
import { showTodos } from '../../layout/show-todos';
import type { ShownTodo } from '../../layout/shown-todo';
import { todoDragType } from '../../layout/todo-drag-type';
import { todoDueOn } from '../../layout/todo-due-on';
import type { TodoMove } from '../../layout/todo-move';
import { todosOnDay } from '../../layout/todos-on-day';
import { TodoChip } from '../todo-chip/todo-chip';
import { weekdayLabels } from '../../layout/weekday-labels';
import type { WeekdayLabel } from '../mini-month/weekday-label';
import type { MonthChip } from './month-chip';
import type { MonthDay } from './month-day';

const shown: number = 3;
const shownTodos: number = 2;

/**
 * The month view: six weeks of days, each with its first few events and to-dos.
 */
@Component({
  selector: 'app-month-grid',
  imports: [TodoChip],
  templateUrl: './month-grid.html',
  styleUrl: './month-grid.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonthGrid {
  public readonly days: InputSignal<ReadonlyArray<CivilDate>> = input.required<ReadonlyArray<CivilDate>>();
  public readonly focus: InputSignal<CivilDate> = input.required<CivilDate>();
  public readonly today: InputSignal<CivilDate> = input.required<CivilDate>();
  public readonly weekStart: InputSignal<Weekday> = input.required<Weekday>();
  public readonly occurrences: InputSignal<ReadonlyArray<CalendarOccurrence>> =
    input.required<ReadonlyArray<CalendarOccurrence>>();
  public readonly timeZone: InputSignal<string> = input.required<string>();
  public readonly todos: InputSignal<ReadonlyArray<CalendarTodo>> = input<ReadonlyArray<CalendarTodo>>([]);
  public readonly open: OutputEmitterRef<CalendarOccurrence> = output<CalendarOccurrence>();
  public readonly pickDay: OutputEmitterRef<CivilDate> = output<CivilDate>();
  public readonly create: OutputEmitterRef<CivilDate> = output<CivilDate>();
  public readonly completeTodo: OutputEmitterRef<CalendarTodo> = output<CalendarTodo>();
  public readonly moveTodo: OutputEmitterRef<TodoMove> = output<TodoMove>();

  protected readonly weekdays: Signal<ReadonlyArray<WeekdayLabel>> = computed<ReadonlyArray<WeekdayLabel>>(
    (): ReadonlyArray<WeekdayLabel> => weekdayLabels(this.weekStart(), 'short'),
  );
  protected readonly weeks: Signal<ReadonlyArray<ReadonlyArray<MonthDay>>> = computed<
    ReadonlyArray<ReadonlyArray<MonthDay>>
  >((): ReadonlyArray<ReadonlyArray<MonthDay>> => {
    const zone: string = this.timeZone();
    const todos: ReadonlyArray<CalendarTodo> = this.todos();
    return monthWeeks(this.days(), this.focus(), this.today(), this.occurrences(), zone).map(
      (week: ReadonlyArray<MonthCell>): ReadonlyArray<MonthDay> =>
        week.map((cell: MonthCell): MonthDay =>
          this.dayOf(cell, showTodos(todosOnDay(todos, cell.date, zone), zone), zone),
        ),
    );
  });

  /** Lets a to-do be dropped on a day; anything else dragged in is refused. */
  protected allowTodoDrop(event: DragEvent): void {
    if (event.dataTransfer?.types.includes(todoDragType) === true) {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
    }
  }

  /** A to-do dropped on a day becomes due on it, at the time it had. */
  protected dropTodo(event: DragEvent, date: CivilDate): void {
    const id: string | undefined = event.dataTransfer?.getData(todoDragType);
    const todo: CalendarTodo | undefined =
      id === undefined || id === '' ? undefined : this.todos().find((item: CalendarTodo): boolean => item.id === id);
    if (todo !== undefined) {
      event.preventDefault();
      this.moveTodo.emit({ todo, due: todoDueOn(todo, date, this.timeZone()) });
    }
  }

  // The first few events and to-dos each; the rest are counted in "+N more".
  private dayOf(cell: MonthCell, todos: ReadonlyArray<ShownTodo>, zone: string): MonthDay {
    const events: number = Math.min(shown, cell.occurrences.length);
    const visibleTodos: ReadonlyArray<ShownTodo> = todos.slice(0, shownTodos);
    const hidden: number = cell.occurrences.length - events + todos.length - visibleTodos.length;
    return {
      key: cell.key,
      date: cell.date,
      label: cell.date.day === 1 ? formatDate(cell.date, { day: 'numeric', month: 'short' }) : String(cell.date.day),
      ariaLabel: formatDate(cell.date, { weekday: 'long', day: 'numeric', month: 'long' }),
      isInMonth: cell.isInMonth,
      isToday: cell.isToday,
      chips: cell.occurrences.slice(0, events).map((occurrence: CalendarOccurrence): MonthChip => ({
        key: `${occurrence.eventId}|${occurrence.start}`,
        occurrence,
        label: occurrence.isAllDay
          ? occurrence.title
          : `${formatTime(eventTimeRange(occurrence.start, zone), zone)} ${occurrence.title}`,
        colorClass: calendarColorClass('month-chip', occurrence.color),
        isTentative:
          occurrence.myResponse === ResponseStatus.Tentative || occurrence.myResponse === ResponseStatus.NeedsAction,
      })),
      todos: visibleTodos,
      more: hidden > 0 ? `+${String(hidden)} more` : '',
    };
  }
}
