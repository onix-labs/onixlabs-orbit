import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { OrbitEvent } from '@shared/events/orbit-event';
import type { Todo } from '@shared/todos/todo';
import type { TodoList } from '@shared/todos/todo-list';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrbitEvents } from '../../events/orbit-events';
import { TodoTestBed } from '../testing/todo-test-bed';
import type { TodoNoticeActions } from './todo-notice-actions';
import { TodoNotifier } from './todo-notifier';
import type { TodoReminderNotice } from './todo-reminder-notice';
import { TodoReminderScheduler } from './todo-reminder-scheduler';

class FakeNotifier extends TodoNotifier {
  public readonly shown: Array<[TodoReminderNotice, TodoNoticeActions]> = [];

  public show(notice: TodoReminderNotice, actions: TodoNoticeActions): void {
    this.shown.push([notice, actions]);
  }
}

async function settle(): Promise<void> {
  for (let index: number = 0; index < 20; index++) {
    await Promise.resolve();
  }
}

describe('TodoReminderScheduler', (): void => {
  let bed: TodoTestBed;
  let list: TodoList;
  let notifier: FakeNotifier;
  let posted: Array<OrbitEvent>;
  let scheduler: TodoReminderScheduler;

  beforeEach(async (): Promise<void> => {
    bed = await TodoTestBed.create();
    list = await bed.service.createList({ name: 'Home' });
    notifier = new FakeNotifier();
    posted = [];
    const events: OrbitEvents = new OrbitEvents((): void => undefined);
    events.listen(OrbitPartName.Todos, (event: OrbitEvent): void => {
      posted.push(event);
    });
    scheduler = new TodoReminderScheduler(
      bed.store,
      bed.service,
      notifier,
      events,
      bed.clock,
      (): void => undefined,
      (): void => undefined,
    );
  });

  it('shows a reminder once when its time comes', async (): Promise<void> => {
    const todo: Todo = await bed.service.createTodo(list.id, {
      title: 'Call the dentist',
      notes: 'Ask about Friday\nSecond line',
      reminderAt: '2026-11-20T10:05:00.000Z',
    });
    await scheduler.check();
    expect(notifier.shown).toHaveLength(0);
    bed.clock.advance(5 * 60_000);
    await scheduler.check();
    await scheduler.check();
    expect(
      notifier.shown.map(([notice]: [TodoReminderNotice, TodoNoticeActions]): TodoReminderNotice => notice),
    ).toEqual([{ todoId: todo.id, title: 'Call the dentist', body: 'Ask about Friday' }]);
  });

  it('snoozes and completes from the notification’s buttons', async (): Promise<void> => {
    const todo: Todo = await bed.service.createTodo(list.id, {
      title: 'Stretch',
      reminderAt: '2026-11-20T09:59:00.000Z',
    });
    await scheduler.check();
    notifier.shown[0]?.[1].snooze();
    await settle();
    expect((await bed.store.getTodo(todo.id))?.reminderAt).toBe('2026-11-20T10:10:00.000Z');
    bed.clock.advance(10 * 60_000);
    await scheduler.check();
    expect(notifier.shown).toHaveLength(2);
    notifier.shown[1]?.[1].complete();
    await settle();
    expect((await bed.store.getTodo(todo.id))?.completedAt).toBeDefined();
  });

  it('posts todos.todo-due once, keyed by the to-do id', async (): Promise<void> => {
    const todo: Todo = await bed.service.createTodo(list.id, {
      title: 'Pay rent',
      due: { date: '2026-11-20', time: '10:30', timeZone: 'UTC' },
    });
    await scheduler.check();
    expect(posted).toEqual([]);
    bed.clock.advance(31 * 60_000);
    await scheduler.check();
    await scheduler.check();
    expect(posted).toHaveLength(1);
    expect(posted[0]).toMatchObject({ part: OrbitPartName.Todos, kind: 'todos.todo-due', subjectKey: todo.id });
  });

  it('quietly passes over reminders and due days from long ago', async (): Promise<void> => {
    await bed.service.createTodo(list.id, {
      title: 'Ancient',
      due: { date: '2026-10-01', time: '09:00', timeZone: 'UTC' },
      reminderAt: '2026-10-01T09:00:00.000Z',
    });
    await scheduler.check();
    expect(notifier.shown).toEqual([]);
    expect(posted).toEqual([]);
  });

  it('checks on a timer until stopped', async (): Promise<void> => {
    await bed.service.createTodo(list.id, { title: 'Soon', reminderAt: '2026-11-20T10:00:30.000Z' });
    scheduler.start();
    bed.clock.advance(0);
    await settle();
    bed.clock.advance(30_000);
    await settle();
    expect(notifier.shown).toHaveLength(1);
    scheduler.stop();
    expect(bed.clock.pendingTimers).toBe(0);
  });
});
