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
import { Badge } from '@pebble/components/badge/badge';
import { Checkbox } from '@pebble/components/checkbox/checkbox';
import { Icon } from '@pebble/components/icon/icon';
import { Intent } from '@pebble/core/intent';
import { describeRepeat } from '@shared/todos/describe-repeat';
import { isTodoOpen } from '@shared/todos/is-todo-open';
import { hasTodoStarted } from '@shared/todos/has-todo-started';
import type { Todo } from '@shared/todos/todo';
import { TodoPriority } from '@shared/todos/todo-priority';
import type { TodoStep } from '@shared/todos/todo-step';

import { describeDue } from '../../utils/describe-due';

/**
 * One to-do in a list: a tick box, its title, and a line of what matters about it (due, repeat,
 * steps, tags, list).
 */
@Component({
  selector: 'app-todo-row',
  imports: [Badge, Checkbox, Icon],
  templateUrl: './todo-row.html',
  styleUrl: './todo-row.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TodoRow {
  public readonly todo: InputSignal<Todo> = input.required<Todo>();
  public readonly today: InputSignal<string> = input.required<string>();
  public readonly isOpen: InputSignal<boolean> = input<boolean>(false);
  /** The list's name, shown in smart lists that mix lists. */
  public readonly listName: InputSignal<string | undefined> = input<string | undefined>(undefined);
  public readonly isDraggable: InputSignal<boolean> = input<boolean>(false);
  public readonly toggled: OutputEmitterRef<boolean> = output<boolean>();
  public readonly opened: OutputEmitterRef<void> = output();

  protected readonly isDone: Signal<boolean> = computed<boolean>((): boolean => !isTodoOpen(this.todo()));
  protected readonly due: Signal<string | undefined> = computed<string | undefined>((): string | undefined => {
    const due: Todo['due'] = this.todo().due;
    return due === undefined ? undefined : describeDue(due, this.today());
  });
  /** When a to-do not started yet starts, such as "Starts Tue". */
  protected readonly starts: Signal<string | undefined> = computed<string | undefined>((): string | undefined => {
    const todo: Todo = this.todo();
    return todo.startDate === undefined || this.isDone() || hasTodoStarted(todo, this.today())
      ? undefined
      : `Starts ${describeDue({ date: todo.startDate }, this.today())}`;
  });
  protected readonly isOverdue: Signal<boolean> = computed<boolean>(
    (): boolean => !this.isDone() && (this.todo().due?.date ?? '9999') < this.today(),
  );
  protected readonly repeat: Signal<string | undefined> = computed<string | undefined>((): string | undefined => {
    const rule: Todo['repeat'] = this.todo().repeat;
    return rule === undefined ? undefined : describeRepeat(rule, this.todo().due?.date);
  });
  protected readonly steps: Signal<string | undefined> = computed<string | undefined>((): string | undefined => {
    const steps: ReadonlyArray<TodoStep> = this.todo().steps;
    const done: number = steps.filter((step: TodoStep): boolean => step.isCompleted).length;
    return steps.length === 0 ? undefined : `${String(done)} of ${String(steps.length)}`;
  });
  protected readonly priorityIntent: Signal<Intent | undefined> = computed<Intent | undefined>(
    (): Intent | undefined => {
      switch (this.todo().priority) {
        case TodoPriority.High:
          return Intent.Danger;
        case TodoPriority.Medium:
          return Intent.Warning;
        case TodoPriority.Low:
          return Intent.Info;
        case TodoPriority.None:
          return undefined;
      }
    },
  );
}
