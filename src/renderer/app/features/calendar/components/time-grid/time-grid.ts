import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
  type Signal,
  signal,
  viewChild,
  type WritableSignal,
} from '@angular/core';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarTodo } from '@shared/calendar/models/calendar-todo';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import { TimeGridDensity } from '@shared/calendar/models/time-grid-density';
import { eventTimeRange } from '@shared/calendar/recurrence/event-time-range';
import { addDays } from '@shared/calendar/time/add-days';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { compareCivilDates } from '@shared/calendar/time/compare-civil-dates';
import { formatCivilDate } from '@shared/calendar/time/format-civil-date';
import { instantFromZoned } from '@shared/calendar/time/instant-from-zoned';
import { startOfDay } from '@shared/calendar/time/start-of-day';
import type { Weekday } from '@shared/calendar/time/weekday';
import { weekdayOf } from '@shared/calendar/time/weekday-of';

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
import { shiftInstant } from '../../editing/shift-instant';
import { formatDate } from '../../layout/format-date';
import { formatTime } from '../../layout/format-time';
import { layoutBars } from '../../layout/layout-bars';
import { layoutDay } from '../../layout/layout-day';
import type { PlacedBar } from '../../layout/placed-bar';
import type { PlacedTodo } from '../../layout/placed-todo';
import type { PositionedOccurrence } from '../../layout/positioned-occurrence';
import { secondZoneHours } from '../../layout/second-zone-hours';
import { todoDragType } from '../../layout/todo-drag-type';
import { todoDueAt } from '../../layout/todo-due-at';
import type { TodoMove } from '../../layout/todo-move';
import { todosOnDay } from '../../layout/todos-on-day';
import { wallMinute } from '../../layout/wall-minute';
import { zoneAbbreviation } from '../../layout/zone-abbreviation';
import { TodoChip } from '../todo-chip/todo-chip';
import type { DragGhost } from './drag-ghost';
import { DragKind } from './drag-kind';
import type { DragState } from './drag-state';
import type { HourLabel } from './hour-label';
import type { NowLine } from './now-line';
import type { TimeGridBlock } from './time-grid-block';
import type { TimeGridChip } from './time-grid-chip';
import type { TimeGridColumn } from './time-grid-column';
import type { TimeGridSelection } from './time-grid-selection';
import type { TimeGridTodo } from './time-grid-todo';

const day: number = 1440;
const snap: number = 15;
const minute: number = 60_000;
const hourHeights: ReadonlyMap<TimeGridDensity, string> = new Map<TimeGridDensity, string>([
  [TimeGridDensity.Compact, '2rem'],
  [TimeGridDensity.Comfortable, '3rem'],
  [TimeGridDensity.Spacious, '4.5rem'],
]);
const hourFormat: Intl.DateTimeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', timeZone: 'UTC' });

function percent(minutes: number): string {
  return `${String((minutes / day) * 100)}%`;
}

/**
 * The day, work week and week views: a column per day with its events placed by time, an all-day
 * row with a bar for each all-day event, a line at the current time, and a second zone's hours
 * beside the user's when chosen. Drag on empty time to make an event; drag an event to another time
 * or day (past midnight too), or its top or bottom edge to change when it starts or ends; hold ⌥ to
 * drag a copy. All-day events drag along their row. To-dos due on a day sit in the all-day row
 * below the bars, and timed ones at their time; they are dragged with the browser's own drag,
 * carrying only Orbit's to-do type, so they never start an event's drag.
 */
@Component({
  selector: 'app-time-grid',
  imports: [TodoChip],
  templateUrl: './time-grid.html',
  styleUrl: './time-grid.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TimeGrid {
  public readonly days: InputSignal<ReadonlyArray<CivilDate>> = input.required<ReadonlyArray<CivilDate>>();
  public readonly occurrences: InputSignal<ReadonlyArray<CalendarOccurrence>> =
    input.required<ReadonlyArray<CalendarOccurrence>>();
  public readonly timeZone: InputSignal<string> = input.required<string>();
  public readonly today: InputSignal<CivilDate> = input.required<CivilDate>();
  public readonly now: InputSignal<number> = input.required<number>();
  public readonly workingDays: InputSignal<ReadonlyArray<Weekday>> = input<ReadonlyArray<Weekday>>([]);
  public readonly workingHoursStart: InputSignal<number> = input<number>(9 * 60);
  public readonly workingHoursEnd: InputSignal<number> = input<number>(17 * 60);
  /** A zone whose hours are shown beside the user's own, or empty for none. */
  public readonly secondTimeZone: InputSignal<string> = input<string>('');
  public readonly density: InputSignal<TimeGridDensity> = input<TimeGridDensity>(TimeGridDensity.Comfortable);
  /** Minutes after midnight the view opens scrolled to; the start of working hours when unset. */
  public readonly startMinute: InputSignal<number | undefined> = input<number | undefined>(undefined);
  /** The to-dos due on the days shown; none while the calendar hides to-dos. */
  public readonly todos: InputSignal<ReadonlyArray<CalendarTodo>> = input<ReadonlyArray<CalendarTodo>>([]);
  public readonly create: OutputEmitterRef<TimeGridSelection> = output<TimeGridSelection>();
  public readonly move: OutputEmitterRef<OccurrenceMove> = output<OccurrenceMove>();
  public readonly open: OutputEmitterRef<CalendarOccurrence> = output<CalendarOccurrence>();
  public readonly menu: OutputEmitterRef<OccurrenceMenuRequest> = output<OccurrenceMenuRequest>();
  public readonly completeTodo: OutputEmitterRef<CalendarTodo> = output<CalendarTodo>();
  public readonly moveTodo: OutputEmitterRef<TodoMove> = output<TodoMove>();

  protected readonly drag: WritableSignal<DragState | undefined> = signal<DragState | undefined>(undefined);
  protected readonly allDayDrag: DayDragTracker = new DayDragTracker();
  protected readonly columnCount: Signal<number> = computed<number>((): number => this.days().length);
  protected readonly workingTop: Signal<string> = computed<string>((): string => percent(this.workingHoursStart()));
  protected readonly workingHeight: Signal<string> = computed<string>((): string =>
    percent(Math.max(0, this.workingHoursEnd() - this.workingHoursStart())),
  );
  protected readonly hours: ReadonlyArray<HourLabel> = Array.from(
    { length: 24 },
    (_value: unknown, hour: number): HourLabel => ({
      key: String(hour),
      label: hour === 0 ? '' : hourFormat.format(Date.UTC(2026, 0, 1, hour)),
      top: percent(hour * 60),
    }),
  );
  protected readonly hourHeight: Signal<string> = computed<string>(
    (): string => hourHeights.get(this.density()) ?? '3rem',
  );
  protected readonly zoneCount: Signal<number> = computed<number>((): number => (this.secondTimeZone() === '' ? 1 : 2));
  protected readonly secondHours: Signal<ReadonlyArray<HourLabel>> = computed<ReadonlyArray<HourLabel>>(
    (): ReadonlyArray<HourLabel> => {
      const second: string = this.secondTimeZone();
      const first: CivilDate | undefined = this.days()[0];
      return second === '' || first === undefined ? [] : secondZoneHours(first, this.timeZone(), second);
    },
  );
  protected readonly zoneName: Signal<string> = computed<string>((): string =>
    zoneAbbreviation(this.now(), this.timeZone()),
  );
  protected readonly secondZoneName: Signal<string> = computed<string>((): string =>
    this.secondTimeZone() === '' ? '' : zoneAbbreviation(this.now(), this.secondTimeZone()),
  );
  protected readonly columns: Signal<ReadonlyArray<TimeGridColumn>> = computed<ReadonlyArray<TimeGridColumn>>(
    (): ReadonlyArray<TimeGridColumn> => {
      const zone: string = this.timeZone();
      const occurrences: ReadonlyArray<CalendarOccurrence> = this.occurrences();
      const todos: ReadonlyArray<CalendarTodo> = this.todos();
      const lanes: number = this.barLanes();
      const working: ReadonlyArray<Weekday> = this.workingDays();
      return this.days().map((date: CivilDate, index: number): TimeGridColumn => ({
        key: formatCivilDate(date),
        date,
        column: index + 1,
        weekday: formatDate(date, { weekday: 'short' }),
        dayNumber: String(date.day),
        ariaLabel: formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' }),
        isToday: compareCivilDates(date, this.today()) === 0,
        isWorkingDay: working.length === 0 || working.includes(weekdayOf(date)),
        blocks: layoutDay(occurrences, date, zone).map((item: PositionedOccurrence): TimeGridBlock =>
          this.block(item, zone),
        ),
        ...this.todosOf(todosOnDay(todos, date, zone), zone, lanes),
      }));
    },
  );
  /** The all-day events, each one bar across the days it covers. */
  protected readonly allDay: Signal<ReadonlyArray<TimeGridChip>> = computed<ReadonlyArray<TimeGridChip>>(
    (): ReadonlyArray<TimeGridChip> =>
      layoutBars(this.days(), this.occurrences(), this.timeZone(), false).map((bar: PlacedBar): TimeGridChip =>
        this.chip(bar),
      ),
  );
  /** The all-day row's grid rows: one per lane of bars, then one per to-do of the busiest day, and at least one. */
  protected readonly allDayRows: Signal<string> = computed<string>((): string => {
    const lanes: number = Math.max(
      1,
      this.barLanes() + Math.max(0, ...this.columns().map((column: TimeGridColumn): number => column.dayTodos.length)),
    );
    return Array.from({ length: lanes }, (): string => 'minmax(1.5rem, auto)').join(' ');
  });
  /** The days an all-day drag would put its event on, by `YYYY-MM-DD`. */
  protected readonly allDayTargets: Signal<ReadonlySet<string>> = computed<ReadonlySet<string>>(
    (): ReadonlySet<string> => {
      const drag: DayDragState | undefined = this.allDayDrag.drag();
      if (drag?.hasMoved !== true) {
        return new Set<string>();
      }
      const zone: string = this.timeZone();
      return coveredDayKeys(drag.occurrence, dayDragTimes(drag, zone), this.days(), zone);
    },
  );
  protected readonly ghosts: Signal<ReadonlyArray<DragGhost>> = computed<ReadonlyArray<DragGhost>>(
    (): ReadonlyArray<DragGhost> => {
      const drag: DragState | undefined = this.drag();
      const times: readonly [number, number] | undefined = drag?.hasMoved === true ? this.dragTimes(drag) : undefined;
      return times === undefined ? [] : this.ghostPieces(times[0], times[1], drag?.isCopy === true);
    },
  );
  protected readonly isCopying: Signal<boolean> = computed<boolean>((): boolean => {
    const drag: DragState | undefined = this.drag();
    const allDay: DayDragState | undefined = this.allDayDrag.drag();
    return (drag?.isCopy === true && drag.hasMoved) || (allDay?.isCopy === true && allDay.hasMoved);
  });
  protected readonly nowLine: Signal<NowLine | undefined> = computed<NowLine | undefined>((): NowLine | undefined => {
    const index: number = this.days().findIndex(
      (date: CivilDate): boolean => compareCivilDates(date, this.today()) === 0,
    );
    return index < 0 ? undefined : { day: index, top: percent(wallMinute(this.now(), this.timeZone())) };
  });

  /** How many lanes the all-day bars take; the day's to-dos sit in the rows below them. */
  private readonly barLanes: Signal<number> = computed<number>((): number =>
    Math.max(0, ...this.allDay().map((chip: TimeGridChip): number => chip.gridRow)),
  );
  private readonly scroller: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>('scroller');
  private readonly surface: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>('surface');
  private readonly allDayRow: Signal<ElementRef<HTMLElement>> =
    viewChild.required<ElementRef<HTMLElement>>('allDayRow');

  public constructor() {
    // Open at the hour the user chose, or on the working day, rather than at midnight.
    afterNextRender((): void => {
      const element: HTMLElement = this.scroller().nativeElement;
      const start: number = this.startMinute() ?? this.workingHoursStart();
      element.scrollTop = Math.max(0, (start / day) * element.scrollHeight - 24);
    });
  }

  /**
   * A click on an event. A draggable event is opened by the pointer itself in `pointerUp`: the grid
   * captures the pointer on a press, so Chromium sends the click to the grid, not to the event.
   * Clicks from the keyboard (Return or Space, `detail` 0) and on events that can't be dragged
   * arrive here.
   */
  protected openBlock(occurrence: CalendarOccurrence, event: MouseEvent): void {
    if (event.detail === 0 || !canDrag(occurrence)) {
      this.open.emit(occurrence);
    }
  }

  protected showMenu(event: MouseEvent, occurrence: CalendarOccurrence): void {
    event.preventDefault();
    this.menu.emit({ occurrence, x: event.clientX, y: event.clientY });
  }

  protected createAllDay(date: CivilDate): void {
    this.create.emit({ start: formatCivilDate(date), end: formatCivilDate(addDays(date, 1)), isAllDay: true });
  }

  protected pointerDown(event: PointerEvent): void {
    if (event.button !== 0) {
      return;
    }
    const point: readonly [number, number] | undefined = this.pointAt(event);
    if (point === undefined) {
      return;
    }
    const [dayIndex, at] = point;
    const target: Element | null = event.target instanceof Element ? event.target : null;
    if (target !== null && target.closest('[data-todo]') !== null) {
      // A to-do in the grid takes its own clicks and drags: a press on it never starts an event.
      return;
    }
    const blockKey: string | null | undefined = target?.closest('[data-block]')?.getAttribute('data-block');
    const block: TimeGridBlock | undefined =
      blockKey === null || blockKey === undefined ? undefined : this.findBlock(blockKey);
    if (block !== undefined && !block.isDraggable) {
      return;
    }
    const edge: string | null | undefined = target?.closest('[data-resize]')?.getAttribute('data-resize');
    const kind: DragKind =
      block === undefined
        ? DragKind.Create
        : edge === 'start'
          ? DragKind.StretchStart
          : edge === 'end'
            ? DragKind.StretchEnd
            : DragKind.Move;
    this.drag.set({
      kind,
      pointerId: event.pointerId,
      originDay: dayIndex,
      originMinute: at,
      day: dayIndex,
      minute: at,
      block,
      hasMoved: false,
      isCopy: event.altKey,
    });
    try {
      this.surface().nativeElement.setPointerCapture(event.pointerId);
    } catch {
      // Not every environment lets a page capture the pointer; the drag still works inside the grid.
    }
  }

  protected pointerMove(event: PointerEvent): void {
    const drag: DragState | undefined = this.drag();
    const point: readonly [number, number] | undefined = this.pointAt(event);
    if (drag?.pointerId !== event.pointerId || point === undefined) {
      return;
    }
    const [dayIndex, at] = point;
    const hasMoved: boolean = drag.hasMoved || dayIndex !== drag.originDay || Math.abs(at - drag.originMinute) >= snap;
    this.drag.set({ ...drag, day: dayIndex, minute: at, hasMoved, isCopy: event.altKey });
  }

  protected pointerUp(event: PointerEvent): void {
    const drag: DragState | undefined = this.drag();
    if (drag?.pointerId !== event.pointerId) {
      return;
    }
    this.drag.set(undefined);
    if (drag.kind === DragKind.Create) {
      this.finishCreate(drag);
      return;
    }
    const block: TimeGridBlock | undefined = drag.block;
    if (block === undefined) {
      return;
    }
    if (!drag.hasMoved) {
      // Pressed and let go without moving: a click, which opens the event.
      this.open.emit(block.occurrence);
      return;
    }
    const times: readonly [number, number] | undefined = this.dragTimes(drag);
    if (times === undefined) {
      return;
    }
    this.move.emit({
      occurrence: block.occurrence,
      start: new Date(times[0]).toISOString(),
      end: new Date(times[1]).toISOString(),
      isCopy: drag.kind === DragKind.Move && event.altKey,
    });
  }

  protected cancel(): void {
    this.drag.set(undefined);
  }

  protected allDayPointerDown(event: PointerEvent): void {
    if (event.button !== 0 || !(event.target instanceof Element)) {
      return;
    }
    const key: string | null | undefined = event.target.closest('[data-drag]')?.getAttribute('data-drag');
    const occurrence: CalendarOccurrence | undefined = this.occurrences().find(
      (item: CalendarOccurrence): boolean => occurrenceKey(item) === key,
    );
    const index: number | undefined = this.allDayIndexAt(event);
    if (occurrence === undefined || !canDrag(occurrence) || index === undefined) {
      return;
    }
    const edge: string | null | undefined = event.target.closest('[data-stretch]')?.getAttribute('data-stretch');
    const kind: DayDragKind =
      edge === 'start' ? DayDragKind.StretchStart : edge === 'end' ? DayDragKind.StretchEnd : DayDragKind.Move;
    this.allDayDrag.begin(event, occurrence, kind, index, this.allDayRow().nativeElement);
  }

  protected allDayPointerMove(event: PointerEvent): void {
    this.allDayDrag.update(event, this.allDayIndexAt(event));
  }

  protected allDayPointerUp(event: PointerEvent): void {
    const drag: DayDragState | undefined = this.allDayDrag.end(event);
    if (drag === undefined) {
      return;
    }
    if (!drag.hasMoved) {
      this.open.emit(drag.occurrence);
      return;
    }
    const move: OccurrenceMove | undefined = dayDragMove(drag, this.timeZone());
    if (move !== undefined) {
      this.move.emit(move);
    }
  }

  protected allDayCancel(): void {
    this.allDayDrag.cancel();
  }

  /** Lets a to-do be dropped here; anything else dragged in is refused. */
  protected allowTodoDrop(event: DragEvent): void {
    if (event.dataTransfer?.types.includes(todoDragType) === true) {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
    }
  }

  /** A to-do dropped in the all-day row becomes due on the day under it, with no time. */
  protected dropTodoOnDay(event: DragEvent): void {
    const todo: CalendarTodo | undefined = this.droppedTodo(event);
    const index: number | undefined = this.allDayIndexAt(event);
    const date: CivilDate | undefined = index === undefined ? undefined : this.days()[index];
    if (todo !== undefined && date !== undefined) {
      this.moveTodo.emit({ todo, due: { date: formatCivilDate(date) } });
    }
  }

  /** A to-do dropped among the hours becomes due at that time, to the quarter hour. */
  protected dropTodoAt(event: DragEvent): void {
    const todo: CalendarTodo | undefined = this.droppedTodo(event);
    const point: readonly [number, number] | undefined = this.pointAt(event);
    const date: CivilDate | undefined = point === undefined ? undefined : this.days()[point[0]];
    if (todo === undefined || point === undefined || date === undefined) {
      return;
    }
    this.moveTodo.emit({ todo, due: todoDueAt(todo, this.instantAt(date, Math.min(day - snap, point[1]))) });
  }

  private finishCreate(drag: DragState): void {
    const date: CivilDate | undefined = this.days()[drag.day];
    if (date === undefined) {
      return;
    }
    const times: readonly [number, number] | undefined = drag.hasMoved
      ? this.dragTimes(drag)
      : [this.instantAt(date, drag.originMinute), this.instantAt(date, Math.min(day, drag.originMinute + 60))];
    if (times === undefined) {
      return;
    }
    this.create.emit({
      start: new Date(times[0]).toISOString(),
      end: new Date(times[1]).toISOString(),
      isAllDay: false,
    });
  }

  /**
   * The start and end a drag would give, as instants. Moving keeps the event's length and shifts
   * its start by the drag on the wall clock, so it can cross midnight or a change of the clocks;
   * stretching moves one end to the pointer, never past the other.
   */
  private dragTimes(drag: DragState): readonly [number, number] | undefined {
    const date: CivilDate | undefined = this.days()[drag.day];
    if (date === undefined) {
      return undefined;
    }
    const zone: string = this.timeZone();
    const occurrence: CalendarOccurrence | undefined = drag.block?.occurrence;
    if (drag.kind === DragKind.Create || occurrence === undefined) {
      const low: number = Math.min(drag.originMinute, drag.minute);
      const high: number = Math.max(drag.originMinute, drag.minute, low + snap);
      return [this.instantAt(date, low), this.instantAt(date, high)];
    }
    const start: number = eventTimeRange(occurrence.start, zone);
    const end: number = eventTimeRange(occurrence.end, zone);
    const pointer: number = this.instantAt(date, drag.minute);
    switch (drag.kind) {
      case DragKind.StretchStart:
        return [Math.min(pointer, end - snap * minute), end];
      case DragKind.StretchEnd:
        return [start, Math.max(pointer, start + snap * minute)];
      case DragKind.Move: {
        const shift: number = (drag.day - drag.originDay) * day + (drag.minute - drag.originMinute);
        const moved: number = shiftInstant(start, shift, zone);
        return [moved, moved + (end - start)];
      }
    }
  }

  /** The outline of a drag: a piece in each column the times cover, the times on the first. */
  private ghostPieces(start: number, end: number, isCopy: boolean): ReadonlyArray<DragGhost> {
    const zone: string = this.timeZone();
    const label: string = `${isCopy ? 'Copy · ' : ''}${formatTime(start, zone)} – ${formatTime(end, zone)}`;
    const pieces: Array<DragGhost> = [];
    this.days().forEach((date: CivilDate, index: number): void => {
      const dayStart: number = startOfDay(date, zone);
      const dayEnd: number = startOfDay(addDays(date, 1), zone);
      if (start >= dayEnd || end <= dayStart) {
        return;
      }
      const top: number = start <= dayStart ? 0 : wallMinute(start, zone);
      const bottom: number = end >= dayEnd ? day : wallMinute(end, zone);
      pieces.push({
        key: String(index),
        day: index,
        top: percent(top),
        height: percent(Math.max(snap, bottom - top)),
        label: pieces.length === 0 ? label : '',
      });
    });
    return pieces;
  }

  private droppedTodo(event: DragEvent): CalendarTodo | undefined {
    const id: string | undefined = event.dataTransfer?.getData(todoDragType);
    if (id === undefined || id === '') {
      return undefined;
    }
    event.preventDefault();
    return this.todos().find((todo: CalendarTodo): boolean => todo.id === id);
  }

  private pointAt(event: MouseEvent): readonly [number, number] | undefined {
    const rect: DOMRect = this.surface().nativeElement.getBoundingClientRect();
    const count: number = this.days().length;
    if (rect.height <= 0 || rect.width <= 0 || count === 0) {
      return undefined;
    }
    const dayIndex: number = Math.min(
      count - 1,
      Math.max(0, Math.floor(((event.clientX - rect.left) / rect.width) * count)),
    );
    const raw: number = ((event.clientY - rect.top) / rect.height) * day;
    return [dayIndex, Math.min(day, Math.max(0, Math.round(raw / snap) * snap))];
  }

  private allDayIndexAt(event: MouseEvent): number | undefined {
    const rect: DOMRect = this.allDayRow().nativeElement.getBoundingClientRect();
    const count: number = this.days().length;
    if (rect.width <= 0 || count === 0) {
      return undefined;
    }
    return Math.min(count - 1, Math.max(0, Math.floor(((event.clientX - rect.left) / rect.width) * count)));
  }

  private instantAt(date: CivilDate, at: number): number {
    if (at >= day) {
      return startOfDay(addDays(date, 1), this.timeZone());
    }
    return instantFromZoned({ ...date, hour: Math.floor(at / 60), minute: at % 60, second: 0 }, this.timeZone());
  }

  private findBlock(key: string): TimeGridBlock | undefined {
    for (const column of this.columns()) {
      const found: TimeGridBlock | undefined = column.blocks.find((block: TimeGridBlock): boolean => block.key === key);
      if (found !== undefined) {
        return found;
      }
    }
    return undefined;
  }

  private todosOf(
    placed: ReadonlyArray<PlacedTodo>,
    zone: string,
    lanes: number,
  ): Pick<TimeGridColumn, 'dayTodos' | 'timedTodos'> {
    const dayTodos: Array<TimeGridTodo> = [];
    const timedTodos: Array<TimeGridTodo> = [];
    for (const item of placed) {
      if (item.instant === undefined) {
        dayTodos.push({ key: item.todo.id, todo: item.todo, time: '', top: '0%', row: lanes + dayTodos.length + 1 });
      } else {
        timedTodos.push({
          key: item.todo.id,
          todo: item.todo,
          time: formatTime(item.instant, zone),
          top: percent(item.minute ?? 0),
          row: 0,
        });
      }
    }
    return { dayTodos, timedTodos };
  }

  private chip(bar: PlacedBar): TimeGridChip {
    const { occurrence } = bar;
    const isDraggable: boolean = canDrag(occurrence);
    return {
      key: `${occurrenceKey(occurrence)}|${String(bar.first)}`,
      occurrenceKey: occurrenceKey(occurrence),
      occurrence,
      colorClass: calendarColorClass('grid-chip', occurrence.color),
      gridColumn: `${String(bar.first + 1)} / span ${String(bar.span)}`,
      gridRow: bar.lane + 1,
      isDraggable,
      canStretchStart: isDraggable && !bar.continuesBefore,
      canStretchEnd: isDraggable && !bar.continuesAfter,
      continuesBefore: bar.continuesBefore,
      continuesAfter: bar.continuesAfter,
    };
  }

  private block(item: PositionedOccurrence, zone: string): TimeGridBlock {
    const { occurrence } = item;
    const start: number = eventTimeRange(occurrence.start, zone);
    const end: number = eventTimeRange(occurrence.end, zone);
    const time: string = `${formatTime(start, zone)} – ${formatTime(end, zone)}`;
    const isDraggable: boolean = canDrag(occurrence);
    return {
      key: `${occurrence.eventId}|${occurrence.start}|${String(item.startMinute)}`,
      occurrenceKey: occurrenceKey(occurrence),
      occurrence,
      startMinute: item.startMinute,
      endMinute: item.endMinute,
      top: percent(item.startMinute),
      height: percent(item.endMinute - item.startMinute),
      left: `${String((item.column / item.columns) * 100)}%`,
      width: `${String(100 / item.columns)}%`,
      time,
      colorClass: calendarColorClass('grid-event', occurrence.color),
      ariaLabel: `${occurrence.title}, ${time}${occurrence.location === '' ? '' : `, ${occurrence.location}`}${occurrence.isUnsaved === true ? ', not saved to your account' : ''}${occurrence.isRepeatApproximate === true ? ', repeat may be shown wrongly' : ''}`,
      isDraggable,
      canStretchStart: isDraggable && !item.continuesBefore,
      canStretchEnd: isDraggable && !item.continuesAfter,
      isTentative:
        occurrence.myResponse === ResponseStatus.Tentative || occurrence.myResponse === ResponseStatus.NeedsAction,
      isShort: item.endMinute - item.startMinute < 45,
    };
  }
}
