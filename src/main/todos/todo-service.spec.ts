import { SnoozeChoice } from '@shared/todos/snooze-choice';
import { TimedReminderDefault } from '@shared/todos/timed-reminder-default';
import type { CompleteTodoResult } from '@shared/todos/complete-todo-result';
import { createTodoListId } from '@shared/todos/create-todo-list-id';
import type { ExportedTodoList } from '@shared/todos/exported-todo-list';
import { RepeatFrequency } from '@shared/todos/repeat-frequency';
import { SmartListKind } from '@shared/todos/smart-list-kind';
import type { Todo } from '@shared/todos/todo';
import type { TodoList } from '@shared/todos/todo-list';
import type { TodoListSummary } from '@shared/todos/todo-list-summary';
import { TodoPriority } from '@shared/todos/todo-priority';
import type { TodoSection } from '@shared/todos/todo-section';
import type { TodoStep } from '@shared/todos/todo-step';
import type { TodosOverview } from '@shared/todos/todos-overview';
import { Weekday } from '@shared/todos/weekday';
import { beforeEach, describe, expect, it } from 'vitest';

import { TodoTestBed } from './testing/todo-test-bed';
import { TodoListNotFoundError } from './todo-list-not-found-error';
import { TodoSectionNotFoundError } from './todo-section-not-found-error';

describe('TodoService', (): void => {
  let bed: TodoTestBed;
  let list: TodoList;

  beforeEach(async (): Promise<void> => {
    bed = await TodoTestBed.create();
    list = await bed.service.createList({ name: 'Home' });
  });

  it('keeps lists and every field of a to-do in SQLite', async (): Promise<void> => {
    const todo: Todo = await bed.service.createTodo(list.id, {
      title: ' Pay the council tax ',
      notes: 'Ref 1234',
      due: { date: '2026-12-01', time: '17:30', timeZone: 'Europe/London' },
      reminderAt: '2026-12-01T16:30:00.000Z',
      repeat: { frequency: RepeatFrequency.Monthly, interval: 1, weekdays: [] },
      priority: TodoPriority.High,
      isFlagged: true,
      tags: ['money', 'money', 'home'],
      steps: [{ title: 'Find the letter' }, { title: 'Pay', isCompleted: true }],
    });
    expect(await bed.store.getTodo(todo.id)).toEqual(todo);
    expect(todo).toMatchObject({ title: 'Pay the council tax', tags: ['money', 'home'], order: 0 });
    expect(todo.steps.map((step: TodoStep): boolean => step.isCompleted)).toEqual([false, true]);
    expect(bed.changes.length).toBeGreaterThan(0);
  });

  it('counts smart lists and open to-dos per list', async (): Promise<void> => {
    await bed.service.createTodo(list.id, { title: 'Overdue', due: { date: '2026-11-19' } });
    await bed.service.createTodo(list.id, { title: 'Later', due: { date: '2026-12-25' }, isFlagged: true });
    const done: Todo = await bed.service.createTodo(list.id, { title: 'Done' });
    await bed.service.completeTodo(done.id, true);
    const overview: TodosOverview = await bed.service.overview();
    expect(overview.counts).toEqual({
      today: 1,
      overdue: 1,
      tomorrow: 0,
      upcoming: 1,
      flagged: 1,
      completed: 1,
      anytime: 0,
      all: 2,
    });
    expect(overview.lists.map((item: TodoListSummary): number => item.openCount)).toEqual([2]);
    const today: ReadonlyArray<Todo> = await bed.service.listTodos({ smartList: SmartListKind.Today });
    expect(today.map((item: Todo): string => item.title)).toEqual(['Overdue']);
    const overdue: ReadonlyArray<Todo> = await bed.service.listTodos({ smartList: SmartListKind.Overdue });
    expect(overdue.map((item: Todo): string => item.title)).toEqual(['Overdue']);
  });

  it('keeps a start date, clears it with null, and moves it on with a repeat', async (): Promise<void> => {
    const todo: Todo = await bed.service.createTodo(list.id, {
      title: 'File the return',
      due: { date: '2026-11-30' },
      startDate: '2026-11-25',
      repeat: { frequency: RepeatFrequency.Monthly, interval: 1, weekdays: [] },
    });
    expect((await bed.store.getTodo(todo.id))?.startDate).toBe('2026-11-25');
    expect(await bed.service.listTodos({ smartList: SmartListKind.Upcoming })).toEqual([]);
    expect(
      (await bed.service.listTodos({ smartList: SmartListKind.Anytime })).map((item: Todo): string => item.id),
    ).toEqual([todo.id]);

    const result: CompleteTodoResult = await bed.service.completeTodo(todo.id, true);
    expect(result.next).toMatchObject({ due: { date: '2026-12-30' }, startDate: '2026-12-25' });

    const cleared: Todo = await bed.service.updateTodo(todo.id, { startDate: null });
    expect(cleared.startDate).toBeUndefined();
  });

  it('repeats on the first Monday of the month, and stops after its last day', async (): Promise<void> => {
    const todo: Todo = await bed.service.createTodo(list.id, {
      title: 'Team breakfast',
      due: { date: '2026-12-07' },
      repeat: { frequency: RepeatFrequency.Monthly, interval: 1, weekdays: [], weekOfMonth: 1, until: '2027-01-31' },
    });

    const first: CompleteTodoResult = await bed.service.completeTodo(todo.id, true);
    expect(first.next?.due).toEqual({ date: '2027-01-04' });

    const second: CompleteTodoResult = await bed.service.completeTodo(first.next?.id ?? todo.id, true);
    expect(second.next).toBeUndefined();
  });

  it('adds, renames, folds, reorders and deletes sections, and files to-dos under them', async (): Promise<void> => {
    const errands: TodoSection = await bed.service.createSection(list.id, ' Errands ');
    const calls: TodoSection = await bed.service.createSection(list.id, 'Calls');
    const todo: Todo = await bed.service.createTodo(list.id, { title: 'Post the parcel' });

    const filed: Todo = await bed.service.updateTodo(todo.id, { sectionId: errands.id });
    expect(filed.sectionId).toBe(errands.id);
    await bed.service.updateSection({ sectionId: errands.id, name: 'Out and about', isFolded: true });
    await bed.service.reorderSections([calls.id, errands.id]);
    expect(
      (await bed.service.overview()).sections.map(
        (section: TodoSection): string => `${section.name}:${String(section.isFolded)}`,
      ),
    ).toEqual(['Calls:false', 'Out and about:true']);

    await bed.service.deleteSection(errands.id);
    expect((await bed.service.getTodo(todo.id)).sectionId).toBeUndefined();
    expect((await bed.service.overview()).sections).toHaveLength(1);
  });

  it('leaves a section behind when a to-do moves to another list, and refuses another list’s section', async (): Promise<void> => {
    const other: TodoList = await bed.service.createList({ name: 'Work' });
    const section: TodoSection = await bed.service.createSection(list.id, 'Errands');
    const todo: Todo = await bed.service.createTodo(list.id, { title: 'Post the parcel' });
    await bed.service.updateTodo(todo.id, { sectionId: section.id });

    const moved: Todo = await bed.service.updateTodo(todo.id, { listId: other.id });
    expect(moved.sectionId).toBeUndefined();
    await expect(bed.service.updateTodo(todo.id, { sectionId: section.id })).rejects.toThrow(TodoSectionNotFoundError);
  });

  it('exports sections with a list and brings them back on import', async (): Promise<void> => {
    const section: TodoSection = await bed.service.createSection(list.id, 'Errands');
    const todo: Todo = await bed.service.createTodo(list.id, { title: 'Post the parcel', startDate: '2026-12-01' });
    await bed.service.updateTodo(todo.id, { sectionId: section.id });
    const exported: ReadonlyArray<ExportedTodoList> = await bed.service.exportLists(list.id);
    expect(exported[0]?.sections?.map((item: TodoSection): string => item.name)).toEqual(['Errands']);

    await bed.service.importLists([
      {
        name: 'Copy',
        sections: ['Errands'],
        todos: [{ title: 'Post the parcel', section: 'Errands', startDate: '2026-12-01' }],
      },
    ]);

    const copy: TodoList | undefined = (await bed.service.lists()).find(
      (item: TodoList): boolean => item.name === 'Copy',
    );
    const sections: ReadonlyArray<TodoSection> = (await bed.service.overview()).sections.filter(
      (item: TodoSection): boolean => item.listId === copy?.id,
    );
    const [copied]: ReadonlyArray<Todo> = await bed.service.listTodos({ listId: copy?.id });
    expect(sections.map((item: TodoSection): string => item.name)).toEqual(['Errands']);
    expect(copied).toMatchObject({ sectionId: sections[0]?.id, startDate: '2026-12-01' });
  });

  it('renames a tag on every to-do in every list, merging with a tag already in use', async (): Promise<void> => {
    const other: TodoList = await bed.service.createList({ name: 'Work' });
    const first: Todo = await bed.service.createTodo(list.id, { title: 'Bank', tags: ['money', 'bills'] });
    const second: Todo = await bed.service.createTodo(other.id, { title: 'Invoice', tags: ['money'] });

    await bed.service.renameTag('money', 'bills');

    expect((await bed.service.getTodo(first.id)).tags).toEqual(['bills']);
    expect((await bed.service.getTodo(second.id)).tags).toEqual(['bills']);
    expect((await bed.service.overview()).tags).toEqual(['bills']);
  });

  it('deletes a tag from every to-do and keeps the to-dos', async (): Promise<void> => {
    const todo: Todo = await bed.service.createTodo(list.id, { title: 'Bank', tags: ['money', 'home'] });

    await bed.service.deleteTag('money');

    expect((await bed.service.getTodo(todo.id)).tags).toEqual(['home']);
    expect((await bed.service.overview()).tags).toEqual(['home']);
  });

  it('updates fields, clears them with null, and moves a to-do between lists', async (): Promise<void> => {
    const other: TodoList = await bed.service.createList({ name: 'Work' });
    const todo: Todo = await bed.service.createTodo(list.id, { title: 'Call', due: { date: '2026-11-21' } });
    bed.tick();
    const moved: Todo = await bed.service.updateTodo(todo.id, {
      title: 'Call Sam',
      due: null,
      listId: other.id,
      steps: [{ title: 'Find number', isCompleted: false }],
    });
    expect(moved).toMatchObject({ title: 'Call Sam', due: undefined, listId: other.id });
    expect(await bed.service.listTodos({ listId: list.id })).toEqual([]);
    expect(await bed.service.listTodos({ listId: other.id })).toEqual([moved]);
    await expect(bed.service.updateTodo(todo.id, { listId: createTodoListId() })).rejects.toThrow(
      TodoListNotFoundError,
    );
  });

  it('makes the next occurrence when a repeating to-do is completed', async (): Promise<void> => {
    const todo: Todo = await bed.service.createTodo(list.id, {
      title: 'Bins out',
      due: { date: '2026-11-23', time: '07:00' },
      reminderAt: '2026-11-23T06:45:00.000Z',
      repeat: { frequency: RepeatFrequency.Weekly, interval: 1, weekdays: [Weekday.Monday, Weekday.Thursday] },
      steps: [{ title: 'Recycling', isCompleted: true }],
    });
    const result: CompleteTodoResult = await bed.service.completeTodo(todo.id, true);
    expect(result.todo.completedAt).toBe('2026-11-20T10:00:00.000Z');
    expect(result.next).toMatchObject({
      title: 'Bins out',
      due: { date: '2026-11-26', time: '07:00' },
      reminderAt: '2026-11-26T06:45:00.000Z',
      completedAt: undefined,
    });
    expect(result.next?.steps[0]?.isCompleted).toBe(false);
    expect(result.next?.id).not.toBe(todo.id);
  });

  it('takes back the next occurrence when a repeating to-do is reopened', async (): Promise<void> => {
    const todo: Todo = await bed.service.createTodo(list.id, {
      title: 'Bins out',
      due: { date: '2026-11-23' },
      repeat: { frequency: RepeatFrequency.Weekly, interval: 1, weekdays: [] },
    });
    const result: CompleteTodoResult = await bed.service.completeTodo(todo.id, true);
    bed.tick();
    await bed.service.completeTodo(todo.id, false);

    const open: ReadonlyArray<Todo> = (await bed.store.listTodos(list.id)).filter(
      (item: Todo): boolean => item.completedAt === undefined,
    );
    expect(open.map((item: Todo): string => item.id)).toEqual([todo.id]);
    expect(await bed.store.getTodo(result.next?.id ?? todo.id)).toBeUndefined();
  });

  it('keeps a next occurrence that was changed when the first is reopened', async (): Promise<void> => {
    const todo: Todo = await bed.service.createTodo(list.id, {
      title: 'Bins out',
      due: { date: '2026-11-23' },
      repeat: { frequency: RepeatFrequency.Weekly, interval: 1, weekdays: [] },
    });
    const result: CompleteTodoResult = await bed.service.completeTodo(todo.id, true);
    bed.tick();
    await bed.service.updateTodo(result.next?.id ?? todo.id, { notes: 'Green bin this week' });
    await bed.service.completeTodo(todo.id, false);

    expect(await bed.store.getTodo(result.next?.id ?? todo.id)).toBeDefined();
  });

  it('leaves the next occurrence to a service that makes it itself', async (): Promise<void> => {
    bed.microsoft.managesRepeats = true;
    await bed.engine.link({ listId: list.id, service: bed.microsoft.service, remoteListId: 'remote-list-1' });
    const todo: Todo = await bed.service.createTodo(list.id, {
      title: 'Water plants',
      due: { date: '2026-11-20' },
      repeat: { frequency: RepeatFrequency.Daily, interval: 1, weekdays: [] },
    });
    expect((await bed.service.completeTodo(todo.id, true)).next).toBeUndefined();
  });

  it('reorders, snoozes and deletes', async (): Promise<void> => {
    const first: Todo = await bed.service.createTodo(list.id, { title: 'First' });
    const second: Todo = await bed.service.createTodo(list.id, { title: 'Second' });
    await bed.service.reorderTodos([second.id, first.id]);
    expect((await bed.service.listTodos({ listId: list.id })).map((todo: Todo): string => todo.title)).toEqual([
      'Second',
      'First',
    ]);
    expect((await bed.service.snooze(first.id, SnoozeChoice.TenMinutes)).reminderAt).toBe('2026-11-20T10:10:00.000Z');
    await bed.service.deleteTodo(first.id);
    expect(await bed.store.getTodo(first.id)).toBeUndefined();
    await bed.service.deleteList(list.id);
    expect(await bed.service.lists()).toEqual([]);
  });

  it('gives a to-do due at a time a reminder at that time, unless told otherwise', async (): Promise<void> => {
    const timed: Todo = await bed.service.createTodo(list.id, {
      title: 'Call mum',
      due: { date: '2026-11-21', time: '17:00', timeZone: 'UTC' },
    });
    expect(timed.reminderAt).toBe('2026-11-21T17:00:00.000Z');
    const chosen: Todo = await bed.service.createTodo(list.id, {
      title: 'Own reminder',
      due: { date: '2026-11-21', time: '17:00', timeZone: 'UTC' },
      reminderAt: '2026-11-21T16:00:00.000Z',
    });
    expect(chosen.reminderAt).toBe('2026-11-21T16:00:00.000Z');
    const none: Todo = await bed.service.createTodo(list.id, {
      title: 'No reminder',
      due: { date: '2026-11-21', time: '17:00', timeZone: 'UTC' },
      reminderAt: null,
    });
    expect(none.reminderAt).toBeUndefined();
    expect((await bed.service.createTodo(list.id, { title: 'Someday' })).reminderAt).toBeUndefined();
  });

  it('follows the default reminder settings, ten minutes before or none', async (): Promise<void> => {
    bed.reminderSettings = { timed: TimedReminderDefault.TenMinutesBefore, allDayTime: undefined };
    const timed: Todo = await bed.service.createTodo(list.id, {
      title: 'Call mum',
      due: { date: '2026-11-21', time: '17:00', timeZone: 'UTC' },
    });
    expect(timed.reminderAt).toBe('2026-11-21T16:50:00.000Z');
    expect((await bed.service.createTodo(list.id, { title: 'Bins', due: { date: '2026-11-21' } })).reminderAt).toBe(
      undefined,
    );
    bed.reminderSettings = { timed: TimedReminderDefault.None, allDayTime: '08:30' };
    const timedNone: Todo = await bed.service.createTodo(list.id, {
      title: 'Quiet',
      due: { date: '2026-11-21', time: '17:00', timeZone: 'UTC' },
    });
    expect(timedNone.reminderAt).toBeUndefined();
    const allDay: Todo = await bed.service.createTodo(list.id, { title: 'Bins', due: { date: '2026-11-21' } });
    expect(new Date(allDay.reminderAt ?? '').getHours()).toBe(8);
    expect(new Date(allDay.reminderAt ?? '').getMinutes()).toBe(30);
  });

  it('moves a default reminder with its due time, but keeps one the user set or removed', async (): Promise<void> => {
    const todo: Todo = await bed.service.createTodo(list.id, {
      title: 'Call mum',
      due: { date: '2026-11-21', time: '17:00', timeZone: 'UTC' },
    });
    const moved: Todo = await bed.service.updateTodo(todo.id, {
      due: { date: '2026-11-22', time: '18:00', timeZone: 'UTC' },
    });
    expect(moved.reminderAt).toBe('2026-11-22T18:00:00.000Z');
    await bed.service.updateTodo(todo.id, { reminderAt: '2026-11-22T12:00:00.000Z' });
    const kept: Todo = await bed.service.updateTodo(todo.id, {
      due: { date: '2026-11-23', time: '18:00', timeZone: 'UTC' },
    });
    expect(kept.reminderAt).toBe('2026-11-22T12:00:00.000Z');
    await bed.service.updateTodo(todo.id, { reminderAt: null });
    const removed: Todo = await bed.service.updateTodo(todo.id, {
      due: { date: '2026-11-24', time: '18:00', timeZone: 'UTC' },
    });
    expect(removed.reminderAt).toBeUndefined();
    const undated: Todo = await bed.service.createTodo(list.id, { title: 'Later' });
    expect(
      (await bed.service.updateTodo(undated.id, { due: { date: '2026-11-21', time: '09:15', timeZone: 'UTC' } }))
        .reminderAt,
    ).toBe('2026-11-21T09:15:00.000Z');
    expect((await bed.service.updateTodo(undated.id, { due: null })).reminderAt).toBeUndefined();
  });

  it('snoozes for an hour, until this evening, or until tomorrow morning', async (): Promise<void> => {
    const todo: Todo = await bed.service.createTodo(list.id, { title: 'Stretch' });
    expect((await bed.service.snooze(todo.id, SnoozeChoice.OneHour)).reminderAt).toBe('2026-11-20T11:00:00.000Z');
    const evening: Date = new Date((await bed.service.snooze(todo.id, SnoozeChoice.ThisEvening)).reminderAt ?? '');
    expect(evening.getHours()).toBe(18);
    const tomorrow: Date = new Date((await bed.service.snooze(todo.id, SnoozeChoice.Tomorrow)).reminderAt ?? '');
    expect([tomorrow.getHours(), tomorrow.getMinutes()]).toEqual([9, 0]);
    expect(tomorrow.getTime()).toBeGreaterThan(Date.parse('2026-11-20T12:00:00.000Z'));
  });

  it('imports lists as new lists and exports them back', async (): Promise<void> => {
    await bed.service.importLists([
      { name: 'Shopping', todos: [{ title: 'Milk' }, { title: 'Eggs', isFlagged: true }] },
    ]);
    const lists: ReadonlyArray<TodoList> = await bed.service.lists();
    expect(lists.map((item: TodoList): string => item.name)).toEqual(['Home', 'Shopping']);
    const exported: ReadonlyArray<ExportedTodoList> = await bed.service.exportLists(lists[1]?.id);
    expect(exported[0]?.todos.map((todo: Todo): string => todo.title)).toEqual(['Milk', 'Eggs']);
  });
});
