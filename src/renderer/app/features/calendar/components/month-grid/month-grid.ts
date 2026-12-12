import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
  type Signal,
  viewChild,
} from '@angular/core';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarTodo } from '@shared/calendar/models/calendar-todo';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import { eventTimeRange } from '@shared/calendar/recurrence/event-time-range';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import type { Weekday } from '@shared/calendar/time/weekday';

import { calendarColorClass } from '../../calendar-color-class';
import { canDrag } from '../../editing/can-drag';
import { coveredDayKeys } from '../../editing/covered-day-keys';
import { DayDragKind } from '../../editing/day-drag-kind';
import { dayDragMove } from '../../editing/day-drag-move';
import type { DayDragState } from '../../editing/day-drag-state';
import { dayDragTimes } from '../../editing/day-drag-times';
import { DayDragTracker } from '../../editing/day-drag-tracker';
import { occurrenceKey } from '../../editing/occurrence-key';
import type { OccurrenceMenuRequest } from '../../editing/occurrence-menu-request';
import type { OccurrenceMove } from '../../editing/occurrence-move';
import { formatDate } from '../../layout/format-date';
import { formatTime } from '../../layout/format-time';
import { layoutBars } from '../../layout/layout-bars';
import type { MonthCell } from '../../layout/month-cell';
import { monthWeeks } from '../../layout/month-weeks';
import type { PlacedBar } from '../../layout/placed-bar';
import { showTodos } from '../../layout/show-todos';
import type { ShownTodo } from '../../layout/shown-todo';
import { todoDragType } from '../../layout/todo-drag-type';
import { todoDueOn } from '../../layout/todo-due-on';
import type { TodoMove } from '../../layout/todo-move';
import { todosOnDay } from '../../layout/todos-on-day';
import { weekNumberOfRow } from '../../layout/week-number-of-row';
import { weekdayLabels } from '../../layout/weekday-labels';
import type { WeekdayLabel } from '../mini-month/weekday-label';
import { TodoChip } from '../todo-chip/todo-chip';
import type { MonthBar } from './month-bar';
import type { MonthChip } from './month-chip';
import type { MonthDay } from './month-day';
import type { MonthWeek } from './month-week';

/** How many lines of events a day shows before "+n more". */
const shown: number = 3;
/** How many of those may be lanes of bars. */
const barLanes: number = 2;

function isTentative(occurrence: CalendarOccurrence): boolean {
  return occurrence.myResponse === ResponseStatus.Tentative || occurrence.myResponse === ResponseStatus.NeedsAction;
}

/**
 * The month view: six weeks of days, each with its first few events, and the week numbers when the
 * user asks for them, and the to-dos due on each day while the calendar shows them (a to-do is
 * dragged with the browser's own drag, carrying only Orbit's to-do type, so it never starts an
 * event's drag). An event over several days is one bar across them. Events are dragged to other days (⌥ to copy), and an all-day event is
 * stretched by its ends.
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
  public readonly showWeekNumbers: InputSignal<boolean> = input<boolean>(false);
  /** The to-dos due on the days shown; none while the calendar hides to-dos. */
  public readonly todos: InputSignal<ReadonlyArray<CalendarTodo>> = input<ReadonlyArray<CalendarTodo>>([]);
  public readonly open: OutputEmitterRef<CalendarOccurrence> = output<CalendarOccurrence>();
  public readonly pickDay: OutputEmitterRef<CivilDate> = output<CivilDate>();
  public readonly create: OutputEmitterRef<CivilDate> = output<CivilDate>();
  public readonly menu: OutputEmitterRef<OccurrenceMenuRequest> = output<OccurrenceMenuRequest>();
  public readonly move: OutputEmitterRef<OccurrenceMove> = output<OccurrenceMove>();
  public readonly completeTodo: OutputEmitterRef<CalendarTodo> = output<CalendarTodo>();
  public readonly moveTodo: OutputEmitterRef<TodoMove> = output<TodoMove>();

  protected readonly tracker: DayDragTracker = new DayDragTracker();
  protected readonly weekdays: Signal<ReadonlyArray<WeekdayLabel>> = computed<ReadonlyArray<WeekdayLabel>>(
    (): ReadonlyArray<WeekdayLabel> => weekdayLabels(this.weekStart(), 'short'),
  );
  /** The number of each row's week, by row. */
  protected readonly weekNumbers: Signal<ReadonlyArray<string>> = computed<ReadonlyArray<string>>(
    (): ReadonlyArray<string> => {
      const days: ReadonlyArray<CivilDate> = this.days();
      const numbers: Array<string> = [];
      for (let index: number = 0; index < days.length; index += 7) {
        const first: CivilDate | undefined = days[index];
        numbers.push(first === undefined ? '' : String(weekNumberOfRow(first)));
      }
      return numbers;
    },
  );
  protected readonly weeks: Signal<ReadonlyArray<MonthWeek>> = computed<ReadonlyArray<MonthWeek>>(
    (): ReadonlyArray<MonthWeek> => {
      const zone: string = this.timeZone();
      // With week numbers, the days start in the second column.
      const offset: number = this.showWeekNumbers() ? 1 : 0;
      return monthWeeks(this.days(), this.focus(), this.today(), this.occurrences(), zone).map(
        (week: ReadonlyArray<MonthCell>): MonthWeek => this.week(week, zone, offset),
      );
    },
  );
  /** The days a drag would put its event on, by `YYYY-MM-DD`. */
  protected readonly targets: Signal<ReadonlySet<string>> = computed<ReadonlySet<string>>((): ReadonlySet<string> => {
    const drag: DayDragState | undefined = this.tracker.drag();
    if (drag?.hasMoved !== true) {
      return new Set<string>();
    }
    const zone: string = this.timeZone();
    return coveredDayKeys(drag.occurrence, dayDragTimes(drag, zone), this.days(), zone);
  });
  protected readonly isCopying: Signal<boolean> = computed<boolean>((): boolean => {
    const drag: DayDragState | undefined = this.tracker.drag();
    return drag?.isCopy === true && drag.hasMoved;
  });

  private readonly weeksElement: Signal<ElementRef<HTMLElement>> =
    viewChild.required<ElementRef<HTMLElement>>('weekRows');

  protected showMenu(event: MouseEvent, occurrence: CalendarOccurrence): void {
    event.preventDefault();
    this.menu.emit({ occurrence, x: event.clientX, y: event.clientY });
  }

  /**
   * A click on an event. One that can be dragged is opened by the pointer itself in `pointerUp`
   * (the grid holds the pointer from the press, so the click goes to the grid); clicks from the
   * keyboard and on events that can't be dragged arrive here.
   */
  protected openEvent(occurrence: CalendarOccurrence, event: MouseEvent): void {
    if (event.detail === 0 || !canDrag(occurrence)) {
      this.open.emit(occurrence);
    }
  }

  protected pointerDown(event: PointerEvent): void {
    if (event.button !== 0 || !(event.target instanceof Element)) {
      return;
    }
    const key: string | null | undefined = event.target.closest('[data-drag]')?.getAttribute('data-drag');
    const occurrence: CalendarOccurrence | undefined = this.occurrences().find(
      (item: CalendarOccurrence): boolean => occurrenceKey(item) === key,
    );
    const index: number | undefined = this.indexAt(event);
    if (occurrence === undefined || !canDrag(occurrence) || index === undefined) {
      return;
    }
    const stretch: string | null | undefined = event.target.closest('[data-stretch]')?.getAttribute('data-stretch');
    const kind: DayDragKind =
      stretch === 'start' ? DayDragKind.StretchStart : stretch === 'end' ? DayDragKind.StretchEnd : DayDragKind.Move;
    this.tracker.begin(event, occurrence, kind, index, this.weeksElement().nativeElement);
  }

  protected pointerMove(event: PointerEvent): void {
    this.tracker.update(event, this.indexAt(event));
  }

  protected pointerUp(event: PointerEvent): void {
    const drag: DayDragState | undefined = this.tracker.end(event);
    if (drag === undefined) {
      return;
    }
    if (!drag.hasMoved) {
      // Pressed and let go on the same day: a click, which opens the event.
      this.open.emit(drag.occurrence);
      return;
    }
    const move: OccurrenceMove | undefined = dayDragMove(drag, this.timeZone());
    if (move !== undefined) {
      this.move.emit(move);
    }
  }

  protected cancel(): void {
    this.tracker.cancel();
  }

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

  /** The index in `days` of the day under the pointer. */
  private indexAt(event: PointerEvent): number | undefined {
    const element: HTMLElement = this.weeksElement().nativeElement;
    const whole: DOMRect = element.getBoundingClientRect();
    // With week numbers, the days begin where the first day does.
    const firstDay: Element | null = this.showWeekNumbers() ? element.querySelector('.month__day') : null;
    const left: number = firstDay === null ? whole.left : firstDay.getBoundingClientRect().left;
    const rect: DOMRect = new DOMRect(left, whole.top, whole.right - left, whole.height);
    const count: number = this.days().length;
    const rows: number = Math.ceil(count / 7);
    if (rect.width <= 0 || rect.height <= 0 || rows === 0) {
      return undefined;
    }
    const column: number = Math.min(6, Math.max(0, Math.floor(((event.clientX - rect.left) / rect.width) * 7)));
    const row: number = Math.min(rows - 1, Math.max(0, Math.floor(((event.clientY - rect.top) / rect.height) * rows)));
    return Math.min(count - 1, row * 7 + column);
  }

  private week(cells: ReadonlyArray<MonthCell>, zone: string, offset: number): MonthWeek {
    const bars: ReadonlyArray<PlacedBar> = layoutBars(
      cells.map((cell: MonthCell): CivilDate => cell.date),
      this.occurrences(),
      zone,
      true,
    );
    const lanes: number = Math.min(barLanes, Math.max(0, ...bars.map((bar: PlacedBar): number => bar.lane + 1)));
    const barKeys: ReadonlySet<string> = new Set<string>(
      bars.map((bar: PlacedBar): string => occurrenceKey(bar.occurrence)),
    );
    const capacity: number = shown - lanes;
    const todos: ReadonlyArray<CalendarTodo> = this.todos();
    return {
      key: cells[0]?.key ?? '',
      rows: ['auto', ...Array.from({ length: lanes }, (): string => 'auto'), 'minmax(0, 1fr)'].join(' '),
      days: cells.map((cell: MonthCell, index: number): MonthDay => {
        const own: ReadonlyArray<CalendarOccurrence> = cell.occurrences.filter(
          (occurrence: CalendarOccurrence): boolean => !barKeys.has(occurrenceKey(occurrence)),
        );
        const hiddenBars: number = bars.filter(
          (bar: PlacedBar): boolean => bar.lane >= lanes && bar.first <= index && index < bar.first + bar.span,
        ).length;
        // The day's own events and to-dos share its lines below the bars; a to-do keeps one line
        // even on a busy day, so it never hides wholly behind "+n more".
        const dayTodos: ReadonlyArray<ShownTodo> = showTodos(todosOnDay(todos, cell.date, zone), zone);
        const todoLines: number =
          dayTodos.length === 0 ? 0 : Math.min(dayTodos.length, Math.max(1, capacity - own.length));
        const eventLines: number = Math.max(0, capacity - todoLines);
        const hidden: number =
          hiddenBars + Math.max(0, own.length - eventLines) + Math.max(0, dayTodos.length - todoLines);
        return {
          key: cell.key,
          date: cell.date,
          column: index + 1 + offset,
          label:
            cell.date.day === 1 ? formatDate(cell.date, { day: 'numeric', month: 'short' }) : String(cell.date.day),
          ariaLabel: formatDate(cell.date, { weekday: 'long', day: 'numeric', month: 'long' }),
          isInMonth: cell.isInMonth,
          isToday: cell.isToday,
          chips: own.slice(0, eventLines).map((occurrence: CalendarOccurrence): MonthChip => ({
            key: occurrenceKey(occurrence),
            occurrence,
            label: occurrence.isAllDay
              ? occurrence.title
              : `${formatTime(eventTimeRange(occurrence.start, zone), zone)} ${occurrence.title}`,
            colorClass: calendarColorClass('month-chip', occurrence.color),
            isTentative: isTentative(occurrence),
            isDraggable: canDrag(occurrence),
          })),
          todos: dayTodos.slice(0, todoLines),
          more: hidden > 0 ? `+${String(hidden)} more` : '',
        };
      }),
      bars: bars
        .filter((bar: PlacedBar): boolean => bar.lane < lanes)
        .map((bar: PlacedBar): MonthBar => this.bar(bar, zone, offset)),
    };
  }

  private bar(bar: PlacedBar, zone: string, offset: number): MonthBar {
    const { occurrence } = bar;
    const isDraggable: boolean = canDrag(occurrence);
    return {
      key: `${occurrenceKey(occurrence)}|${String(bar.first)}`,
      occurrenceKey: occurrenceKey(occurrence),
      occurrence,
      label:
        occurrence.isAllDay || bar.continuesBefore
          ? occurrence.title
          : `${formatTime(eventTimeRange(occurrence.start, zone), zone)} ${occurrence.title}`,
      colorClass: calendarColorClass('month-bar', occurrence.color),
      gridColumn: `${String(bar.first + 1 + offset)} / span ${String(bar.span)}`,
      gridRow: bar.lane + 2,
      isTentative: isTentative(occurrence),
      isDraggable,
      canStretchStart: isDraggable && occurrence.isAllDay && !bar.continuesBefore,
      canStretchEnd: isDraggable && occurrence.isAllDay && !bar.continuesAfter,
      continuesBefore: bar.continuesBefore,
      continuesAfter: bar.continuesAfter,
    };
  }
}
