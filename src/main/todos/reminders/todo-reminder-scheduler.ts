import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { OrbitEvent } from '@shared/events/orbit-event';
import { dueInstant } from '@shared/todos/due-instant';
import type { Todo } from '@shared/todos/todo';

import type { OrbitEvents } from '../../events/orbit-events';
import type { CancelTimer } from '../clock/cancel-timer';
import type { Clock } from '../clock/clock';
import type { TodoService } from '../todo-service';
import type { TodoStore } from '../todo-store';
import type { TodoNotifier } from './todo-notifier';

/** How often reminders and due days are checked. */
const checkInterval: number = 30_000;
/** How long Snooze puts a reminder off. */
const snoozeMinutes: number = 10;
/**
 * Reminders and due days older than this when first seen (the computer was off for days) are
 * marked as seen without a notification or event, so starting Orbit doesn't bring a flood.
 */
const staleAfter: number = 24 * 60 * 60 * 1000;

/**
 * Shows each to-do's reminder when its time comes, with Complete and Snooze, and posts
 * `todos.todo-due` to agents when a to-do becomes due. Each is done once: changing the reminder or
 * due day arms it again.
 */
export class TodoReminderScheduler {
  private cancel: CancelTimer | undefined = undefined;
  private isChecking: boolean = false;
  private isStopped: boolean = true;

  public constructor(
    private readonly store: TodoStore,
    private readonly todos: TodoService,
    private readonly notifier: TodoNotifier,
    private readonly orbitEvents: OrbitEvents,
    private readonly clock: Clock,
    private readonly openTodos: () => void,
    private readonly onError: (error: unknown) => void,
  ) {}

  public start(): void {
    this.isStopped = false;
    this.schedule(0);
  }

  public stop(): void {
    this.isStopped = true;
    this.cancel?.();
  }

  /** Checks now; also what each timer runs. */
  public async check(): Promise<void> {
    if (this.isChecking) {
      return;
    }
    this.isChecking = true;
    try {
      await this.showReminders();
      await this.postDue();
    } catch (error: unknown) {
      this.onError(error);
    } finally {
      this.isChecking = false;
    }
  }

  private async showReminders(): Promise<void> {
    const now: Date = this.clock.now();
    for (const todo of await this.store.remindersDue(now.toISOString())) {
      await this.store.markReminderFired(todo.id, now.toISOString());
      if (now.getTime() - Date.parse(todo.reminderAt ?? '') > staleAfter) {
        continue;
      }
      this.notifier.show(
        { todoId: todo.id, title: todo.title, body: todo.notes.split('\n')[0] ?? '' },
        {
          complete: (): void => {
            void this.run(async (): Promise<void> => {
              await this.todos.completeTodo(todo.id, true);
            });
          },
          snooze: (): void => {
            void this.run(async (): Promise<void> => {
              await this.todos.snooze(todo.id, snoozeMinutes);
            });
          },
          open: this.openTodos,
        },
      );
    }
  }

  private async postDue(): Promise<void> {
    const now: Date = this.clock.now();
    for (const todo of await this.store.dueNotPosted()) {
      const due: Date | undefined = todo.due === undefined ? undefined : dueInstant(todo.due);
      if (due === undefined || due.getTime() > now.getTime()) {
        continue;
      }
      await this.store.markDuePosted(todo.id, now.toISOString());
      if (now.getTime() - due.getTime() <= staleAfter) {
        this.orbitEvents.post(this.dueEvent(todo, now));
      }
    }
  }

  private dueEvent(todo: Todo, now: Date): OrbitEvent {
    return {
      part: OrbitPartName.Todos,
      kind: 'todos.todo-due',
      subjectKey: todo.id,
      summary: `"${todo.title}" is due`,
      details: { todoId: todo.id, listId: todo.listId, title: todo.title, due: todo.due, priority: todo.priority },
      occurredAt: now.toISOString(),
    };
  }

  private async run(work: () => Promise<void>): Promise<void> {
    try {
      await work();
    } catch (error: unknown) {
      this.onError(error);
    }
  }

  private schedule(delay: number): void {
    this.cancel = this.clock.setTimer(delay, (): void => {
      void this.tick();
    });
  }

  private async tick(): Promise<void> {
    await this.check();
    if (!this.isStopped) {
      this.schedule(checkInterval);
    }
  }
}
