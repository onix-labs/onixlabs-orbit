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
import { formatDate } from '../../layout/format-date';
import { formatTime } from '../../layout/format-time';
import { layoutDay } from '../../layout/layout-day';
import { occurrencesOnDay } from '../../layout/occurrences-on-day';
import type { PlacedTodo } from '../../layout/placed-todo';
import { todoDragType } from '../../layout/todo-drag-type';
import { todoDueAt } from '../../layout/todo-due-at';
import type { TodoMove } from '../../layout/todo-move';
import { todosOnDay } from '../../layout/todos-on-day';
import { TodoChip } from '../todo-chip/todo-chip';
import type { PositionedOccurrence } from '../../layout/positioned-occurrence';
import { wallMinute } from '../../layout/wall-minute';
import type { DragGhost } from './drag-ghost';
import { DragKind } from './drag-kind';
import type { DragState } from './drag-state';
import type { HourLabel } from './hour-label';
import type { NowLine } from './now-line';
import type { TimeGridBlock } from './time-grid-block';
import type { TimeGridChip } from './time-grid-chip';
import type { TimeGridColumn } from './time-grid-column';
import type { TimeGridMove } from './time-grid-move';
import type { TimeGridSelection } from './time-grid-selection';
import type { TimeGridTodo } from './time-grid-todo';

const day: number = 1440;
const snap: number = 15;
const hourFormat: Intl.DateTimeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', timeZone: 'UTC' });

function percent(minutes: number): string {
  return `${String((minutes / day) * 100)}%`;
}

/**
 * The day, work week and week views: a column per day with its events placed by time, an all-day
 * row, and a line at the current time. Drag on empty time to make an event, drag an event to move
 * it, or drag its bottom edge to change when it ends.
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
  /** The to-dos due on the days shown; none while the calendar hides to-dos. */
  public readonly todos: InputSignal<ReadonlyArray<CalendarTodo>> = input<ReadonlyArray<CalendarTodo>>([]);
  public readonly workingDays: InputSignal<ReadonlyArray<Weekday>> = input<ReadonlyArray<Weekday>>([]);
  public readonly workingHoursStart: InputSignal<number> = input<number>(9 * 60);
  public readonly workingHoursEnd: InputSignal<number> = input<number>(17 * 60);
  public readonly create: OutputEmitterRef<TimeGridSelection> = output<TimeGridSelection>();
  public readonly move: OutputEmitterRef<TimeGridMove> = output<TimeGridMove>();
  public readonly open: OutputEmitterRef<CalendarOccurrence> = output<CalendarOccurrence>();
  public readonly completeTodo: OutputEmitterRef<CalendarTodo> = output<CalendarTodo>();
  public readonly moveTodo: OutputEmitterRef<TodoMove> = output<TodoMove>();

  protected readonly drag: WritableSignal<DragState | undefined> = signal<DragState | undefined>(undefined);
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
  protected readonly columns: Signal<ReadonlyArray<TimeGridColumn>> = computed<ReadonlyArray<TimeGridColumn>>(
    (): ReadonlyArray<TimeGridColumn> => {
      const zone: string = this.timeZone();
      const occurrences: ReadonlyArray<CalendarOccurrence> = this.occurrences();
      const todos: ReadonlyArray<CalendarTodo> = this.todos();
      const working: ReadonlyArray<Weekday> = this.workingDays();
      return this.days().map((date: CivilDate): TimeGridColumn => ({
        key: formatCivilDate(date),
        date,
        weekday: formatDate(date, { weekday: 'short' }),
        dayNumber: String(date.day),
        ariaLabel: formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' }),
        isToday: compareCivilDates(date, this.today()) === 0,
        isWorkingDay: working.length === 0 || working.includes(weekdayOf(date)),
        allDay: occurrencesOnDay(occurrences, date, zone)
          .filter((occurrence: CalendarOccurrence): boolean => occurrence.isAllDay)
          .map((occurrence: CalendarOccurrence): TimeGridChip => ({
            key: `${occurrence.eventId}|${occurrence.start}`,
            occurrence,
            colorClass: calendarColorClass('grid-event', occurrence.color),
          })),
        blocks: layoutDay(occurrences, date, zone).map((item: PositionedOccurrence): TimeGridBlock =>
          this.block(item, zone),
        ),
        ...this.todosOf(todosOnDay(todos, date, zone), zone),
      }));
    },
  );
  protected readonly ghost: Signal<DragGhost | undefined> = computed<DragGhost | undefined>(
    (): DragGhost | undefined => {
      const drag: DragState | undefined = this.drag();
      if (drag?.hasMoved !== true) {
        return undefined;
      }
      const [start, end] = this.span(drag);
      const date: CivilDate | undefined = this.days()[drag.day];
      const zone: string = this.timeZone();
      const label: string =
        date === undefined
          ? ''
          : `${formatTime(this.instantAt(date, start), zone)} – ${formatTime(this.instantAt(date, end), zone)}`;
      return {
        day: drag.day,
        startMinute: start,
        endMinute: end,
        top: percent(start),
        height: percent(end - start),
        label,
      };
    },
  );
  protected readonly nowLine: Signal<NowLine | undefined> = computed<NowLine | undefined>((): NowLine | undefined => {
    const index: number = this.days().findIndex(
      (date: CivilDate): boolean => compareCivilDates(date, this.today()) === 0,
    );
    return index < 0 ? undefined : { day: index, top: percent(wallMinute(this.now(), this.timeZone())) };
  });

  private readonly scroller: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>('scroller');
  private readonly surface: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>('surface');
  public constructor() {
    // Open on the working day rather than at midnight.
    afterNextRender((): void => {
      const element: HTMLElement = this.scroller().nativeElement;
      element.scrollTop = Math.max(0, (this.workingHoursStart() / day) * element.scrollHeight - 24);
    });
  }

  /**
   * A click on an event. A draggable event is opened by the pointer itself in `pointerUp`: the grid
   * captures the pointer on a press, so Chromium sends the click to the grid, not to the event.
   * Clicks from the keyboard (Return or Space, `detail` 0) and on events that can't be dragged
   * arrive here.
   */
  protected openBlock(block: TimeGridBlock, event: MouseEvent): void {
    if (event.detail === 0 || !block.isDraggable) {
      this.open.emit(block.occurrence);
    }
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
    const [dayIndex, minute] = point;
    const target: Element | null = event.target instanceof Element ? event.target : null;
    if (target !== null && target.closest('[data-todo]') !== null) {
      // A to-do in the grid takes its own clicks: a press on it never starts a new event.
      return;
    }
    const blockKey: string | null | undefined = target?.closest('[data-block]')?.getAttribute('data-block');
    const block: TimeGridBlock | undefined =
      blockKey === null || blockKey === undefined ? undefined : this.findBlock(blockKey);
    if (block !== undefined && !block.isDraggable) {
      return;
    }
    const kind: DragKind =
      block === undefined
        ? DragKind.Create
        : target?.closest('[data-resize]') === null
          ? DragKind.Move
          : DragKind.Resize;
    this.drag.set({
      kind,
      pointerId: event.pointerId,
      originDay: dayIndex,
      originMinute: minute,
      day: dayIndex,
      minute,
      block,
      hasMoved: false,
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
    const [dayIndex, minute] = point;
    const hasMoved: boolean =
      drag.hasMoved || dayIndex !== drag.originDay || Math.abs(minute - drag.originMinute) >= snap;
    this.drag.set({ ...drag, day: drag.kind === DragKind.Resize ? drag.originDay : dayIndex, minute, hasMoved });
  }

  protected pointerUp(event: PointerEvent): void {
    const drag: DragState | undefined = this.drag();
    if (drag?.pointerId !== event.pointerId) {
      return;
    }
    this.drag.set(undefined);
    const date: CivilDate | undefined = this.days()[drag.day];
    if (date === undefined) {
      return;
    }
    if (drag.kind === DragKind.Create) {
      const [start, end] = drag.hasMoved ? this.span(drag) : [drag.originMinute, Math.min(day, drag.originMinute + 60)];
      this.create.emit({
        start: new Date(this.instantAt(date, start)).toISOString(),
        end: new Date(this.instantAt(date, end)).toISOString(),
        isAllDay: false,
      });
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
    const zone: string = this.timeZone();
    const originalStart: number = eventTimeRange(block.occurrence.start, zone);
    const originalEnd: number = eventTimeRange(block.occurrence.end, zone);
    const [start, end] = this.span(drag);
    const startInstant: number = drag.kind === DragKind.Resize ? originalStart : this.instantAt(date, start);
    const endInstant: number =
      drag.kind === DragKind.Resize ? this.instantAt(date, end) : startInstant + (originalEnd - originalStart);
    this.move.emit({
      occurrence: block.occurrence,
      start: new Date(startInstant).toISOString(),
      end: new Date(endInstant).toISOString(),
    });
  }

  protected cancel(): void {
    this.drag.set(undefined);
  }

  /** Lets a to-do be dropped here; anything else dragged in is refused. */
  protected allowTodoDrop(event: DragEvent): void {
    if (event.dataTransfer?.types.includes(todoDragType) === true) {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
    }
  }

  /** A to-do dropped in the all-day row becomes due on that day, with no time. */
  protected dropTodoOnDay(event: DragEvent, date: CivilDate): void {
    const todo: CalendarTodo | undefined = this.droppedTodo(event);
    if (todo !== undefined) {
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

  /** The start and end minute a drag would give, on its current day. */
  private span(drag: DragState): readonly [number, number] {
    const block: TimeGridBlock | undefined = drag.block;
    if (drag.kind === DragKind.Create) {
      const low: number = Math.min(drag.originMinute, drag.minute);
      const high: number = Math.max(drag.originMinute, drag.minute);
      return [low, Math.max(high, low + snap)];
    }
    if (block === undefined) {
      return [drag.minute, drag.minute + snap];
    }
    if (drag.kind === DragKind.Resize) {
      return [block.startMinute, Math.min(day, Math.max(block.startMinute + snap, drag.minute))];
    }
    const length: number = block.endMinute - block.startMinute;
    const start: number = Math.min(day - length, Math.max(0, block.startMinute + drag.minute - drag.originMinute));
    return [start, start + length];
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

  private instantAt(date: CivilDate, minute: number): number {
    if (minute >= day) {
      return startOfDay(addDays(date, 1), this.timeZone());
    }
    return instantFromZoned(
      { ...date, hour: Math.floor(minute / 60), minute: minute % 60, second: 0 },
      this.timeZone(),
    );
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

  private todosOf(placed: ReadonlyArray<PlacedTodo>, zone: string): Pick<TimeGridColumn, 'dayTodos' | 'timedTodos'> {
    const items: ReadonlyArray<TimeGridTodo> = placed.map((item: PlacedTodo): TimeGridTodo => ({
      key: item.todo.id,
      todo: item.todo,
      time: item.instant === undefined ? '' : formatTime(item.instant, zone),
      top: percent(item.minute ?? 0),
    }));
    return {
      dayTodos: items.filter((item: TimeGridTodo): boolean => item.time === ''),
      timedTodos: items.filter((item: TimeGridTodo): boolean => item.time !== ''),
    };
  }

  private block(item: PositionedOccurrence, zone: string): TimeGridBlock {
    const { occurrence } = item;
    const start: number = eventTimeRange(occurrence.start, zone);
    const end: number = eventTimeRange(occurrence.end, zone);
    const time: string = `${formatTime(start, zone)} – ${formatTime(end, zone)}`;
    return {
      key: `${occurrence.eventId}|${occurrence.start}|${String(item.startMinute)}`,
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
      isDraggable: !occurrence.isReadOnly && !occurrence.isInvitation && !item.continuesBefore && !item.continuesAfter,
      isTentative:
        occurrence.myResponse === ResponseStatus.Tentative || occurrence.myResponse === ResponseStatus.NeedsAction,
      isShort: item.endMinute - item.startMinute < 45,
    };
  }
}
