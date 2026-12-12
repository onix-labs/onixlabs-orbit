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
import type { CalendarTodo } from '@shared/calendar/models/calendar-todo';

import { todoDragType } from '../../layout/todo-drag-type';

/**
 * A to-do due on a day, as the calendar shows it among the events: a tick box that completes it
 * in To-dos, and its title (after its time, when it has one). Dragging it carries its id to the
 * day or time it is dropped on.
 */
@Component({
  selector: 'app-todo-chip',
  templateUrl: './todo-chip.html',
  styleUrl: './todo-chip.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-testid]': "'todo-' + todo().id",
    '[attr.title]': 'label()',
    draggable: 'true',
    '(dragstart)': 'startDrag($event)',
  },
})
export class TodoChip {
  public readonly todo: InputSignal<CalendarTodo> = input.required<CalendarTodo>();
  /** Its time on the calendar's clock, or empty for a to-do due on the day. */
  public readonly time: InputSignal<string> = input<string>('');
  public readonly complete: OutputEmitterRef<CalendarTodo> = output<CalendarTodo>();

  protected readonly label: Signal<string> = computed<string>((): string =>
    this.time() === '' ? `To-do: ${this.todo().title}` : `To-do at ${this.time()}: ${this.todo().title}`,
  );
  protected readonly tickLabel: Signal<string> = computed<string>((): string => `Complete ${this.todo().title}`);

  protected startDrag(event: DragEvent): void {
    if (event.dataTransfer === null) {
      return;
    }
    event.dataTransfer.setData(todoDragType, this.todo().id);
    event.dataTransfer.effectAllowed = 'move';
  }
}
