import type { Todo } from '@shared/todos/todo';
import type { TodoLinkServiceInfo } from '@shared/todos/todo-link-service-info';
import type { TodoList } from '@shared/todos/todo-list';
import type { TodoSyncResult } from '@shared/todos/todo-sync-result';
import { TodoSyncService } from '@shared/todos/todo-sync-service';
import { beforeEach, describe, expect, it } from 'vitest';

import { TodoTestBed } from '../testing/todo-test-bed';
import type { RemoteTodo } from './remote-todo';
import { TodoListAlreadyLinkedError } from './todo-list-already-linked-error';
import { TodoSyncUnavailableError } from './todo-sync-unavailable-error';

describe('TodoSyncEngine', (): void => {
  let bed: TodoTestBed;
  let list: TodoList;

  beforeEach(async (): Promise<void> => {
    bed = await TodoTestBed.create();
    list = await bed.service.createList({ name: 'Groceries' });
  });

  async function titles(): Promise<ReadonlyArray<string>> {
    return (await bed.service.listTodos({ listId: list.id })).map((todo: Todo): string => todo.title);
  }

  it('pushes the list’s to-dos when it is linked, and pulls the service’s', async (): Promise<void> => {
    await bed.service.createTodo(list.id, { title: 'Milk' });
    bed.microsoft.edit('remote-99', { title: 'Bread' });
    bed.tick();
    const linked: TodoList = await bed.engine.link({
      listId: list.id,
      service: TodoSyncService.MicrosoftTodo,
      remoteListId: 'remote-list-1',
    });
    expect(linked.link).toMatchObject({ service: TodoSyncService.MicrosoftTodo, remoteListName: 'Groceries' });
    expect(linked.link?.lastSyncedAt).toBeDefined();
    expect(await titles()).toEqual(['Milk', 'Bread']);
    expect(bed.microsoft.byTitle('Milk')).toBeDefined();
  });

  it('deletes a linked list at its service only when asked', async (): Promise<void> => {
    await bed.service.createTodo(list.id, { title: 'Milk' });
    await bed.engine.link({ listId: list.id, service: TodoSyncService.MicrosoftTodo, remoteListId: 'remote-list-1' });
    expect(bed.microsoft.lists.has('remote-list-1')).toBe(true);

    await bed.engine.deleteAtService(list.id);
    await bed.service.deleteList(list.id);

    expect(bed.microsoft.lists.has('remote-list-1')).toBe(false);
    expect(bed.microsoft.byTitle('Milk')).toBeUndefined();
    // A list that isn't linked has nothing at a service.
    const plain: TodoList = await bed.service.createList({ name: 'Plain' });
    await expect(bed.engine.deleteAtService(plain.id)).resolves.toBeUndefined();
  });

  it('refuses to link one list to a second service, or one service list twice', async (): Promise<void> => {
    await bed.engine.link({ listId: list.id, service: TodoSyncService.MicrosoftTodo, remoteListId: 'remote-list-1' });
    await expect(bed.engine.link({ listId: list.id, service: TodoSyncService.AppleReminders })).rejects.toThrow(
      TodoListAlreadyLinkedError,
    );
    const other: TodoList = await bed.service.createList({ name: 'Other' });
    await expect(
      bed.engine.link({ listId: other.id, service: TodoSyncService.MicrosoftTodo, remoteListId: 'remote-list-1' }),
    ).rejects.toThrow(TodoListAlreadyLinkedError);
  });

  it('refuses a service that cannot be used here', async (): Promise<void> => {
    bed.apple.isAvailable = false;
    await expect(bed.engine.link({ listId: list.id, service: TodoSyncService.AppleReminders })).rejects.toThrow(
      TodoSyncUnavailableError,
    );
    expect((await bed.engine.describeServices()).map((info: TodoLinkServiceInfo): boolean => info.isAvailable)).toEqual(
      [true, false],
    );
  });

  it('merges field by field: the side that changed a field last wins it', async (): Promise<void> => {
    const todo: Todo = await bed.service.createTodo(list.id, { title: 'Milk', notes: 'Semi-skimmed' });
    await bed.engine.link({ listId: list.id, service: TodoSyncService.MicrosoftTodo, remoteListId: 'remote-list-1' });
    const remoteId: string = bed.microsoft.byTitle('Milk')?.remoteId ?? '';
    bed.tick();
    // Orbit changes the notes; a phone later changes the title.
    await bed.service.updateTodo(todo.id, { notes: 'Oat' });
    bed.tick();
    bed.microsoft.edit(remoteId, { title: 'Oat milk', notes: 'Semi-skimmed' });
    bed.tick();
    await bed.service.updateTodo(todo.id, { notes: 'Oat, 2 litres' });
    await bed.engine.sync(list.id);
    expect(await bed.store.getTodo(todo.id)).toMatchObject({ title: 'Oat milk', notes: 'Oat, 2 litres' });
    expect(bed.microsoft.items.get(remoteId)).toMatchObject({ title: 'Oat milk', notes: 'Oat, 2 litres' });
  });

  it('takes a change made at the service even when the service’s clock is a day behind', async (): Promise<void> => {
    const todo: Todo = await bed.service.createTodo(list.id, { title: 'Milk', notes: 'Semi-skimmed' });
    await bed.engine.link({ listId: list.id, service: TodoSyncService.MicrosoftTodo, remoteListId: 'remote-list-1' });
    const remoteId: string = bed.microsoft.byTitle('Milk')?.remoteId ?? '';
    bed.microsoft.clockSkew = -24 * 60 * 60_000;
    bed.tick();
    bed.microsoft.edit(remoteId, { title: 'Oat milk' });

    await bed.engine.sync(list.id);

    expect((await bed.store.getTodo(todo.id))?.title).toBe('Oat milk');
  });

  it('keeps a change made in Orbit even when the service’s clock is a day ahead', async (): Promise<void> => {
    const todo: Todo = await bed.service.createTodo(list.id, { title: 'Milk', notes: 'Semi-skimmed' });
    await bed.engine.link({ listId: list.id, service: TodoSyncService.MicrosoftTodo, remoteListId: 'remote-list-1' });
    const remoteId: string = bed.microsoft.byTitle('Milk')?.remoteId ?? '';
    bed.microsoft.clockSkew = 24 * 60 * 60_000;
    bed.tick();
    // The phone touches the notes only; its clock says tomorrow.
    bed.microsoft.edit(remoteId, { notes: 'Skimmed' });
    bed.tick();
    await bed.service.updateTodo(todo.id, { title: 'Milk, 2 pints' });

    await bed.engine.sync(list.id);

    expect(await bed.store.getTodo(todo.id)).toMatchObject({ title: 'Milk, 2 pints', notes: 'Skimmed' });
    expect(bed.microsoft.items.get(remoteId)).toMatchObject({ title: 'Milk, 2 pints', notes: 'Skimmed' });
  });

  it('keeps a to-do deleted at the service, completed and archived', async (): Promise<void> => {
    const todo: Todo = await bed.service.createTodo(list.id, { title: 'Eggs' });
    await bed.engine.link({ listId: list.id, service: TodoSyncService.MicrosoftTodo, remoteListId: 'remote-list-1' });
    bed.microsoft.remove(bed.microsoft.byTitle('Eggs')?.remoteId ?? '');
    bed.tick();
    const result: TodoSyncResult = await bed.engine.sync(list.id);
    expect(result.archived).toBe(1);
    expect(await bed.store.getTodo(todo.id)).toMatchObject({
      isArchived: true,
      completedAt: bed.clock.now().toISOString(),
    });
    // Changing it later never brings it back at the service.
    await bed.service.updateTodo(todo.id, { title: 'Eggs again' });
    await bed.engine.sync(list.id);
    expect(bed.microsoft.byTitle('Eggs again')).toBeUndefined();
  });

  it('archives a to-do the service lost when Orbit pushes a change to it', async (): Promise<void> => {
    const todo: Todo = await bed.service.createTodo(list.id, { title: 'Tea' });
    await bed.engine.link({ listId: list.id, service: TodoSyncService.MicrosoftTodo, remoteListId: 'remote-list-1' });
    bed.microsoft.items.clear();
    bed.tick();
    await bed.service.updateTodo(todo.id, { notes: 'Green' });
    await bed.engine.sync(list.id);
    expect(await bed.store.getTodo(todo.id)).toMatchObject({ isArchived: true });
  });

  it('deletes the service’s copy when Orbit deletes a to-do', async (): Promise<void> => {
    const todo: Todo = await bed.service.createTodo(list.id, { title: 'Jam' });
    await bed.engine.link({ listId: list.id, service: TodoSyncService.MicrosoftTodo, remoteListId: 'remote-list-1' });
    await bed.service.deleteTodo(todo.id);
    expect((await bed.engine.sync(list.id)).pushed).toBe(1);
    expect(bed.microsoft.byTitle('Jam')).toBeUndefined();
  });

  it('records a failed sync on the link, and recovers on the next', async (): Promise<void> => {
    await bed.engine.link({ listId: list.id, service: TodoSyncService.MicrosoftTodo, remoteListId: 'remote-list-1' });
    await bed.service.createTodo(list.id, { title: 'Rice' });
    bed.microsoft.failNextPull = true;
    await expect(bed.engine.sync(list.id)).rejects.toThrow('The service is down.');
    expect((await bed.store.getLink(list.id))?.lastError).toBe('The service is down.');
    await bed.engine.sync(list.id);
    expect((await bed.store.getLink(list.id))?.lastError).toBeUndefined();
    expect(bed.microsoft.byTitle('Rice')).toBeDefined();
  });

  it('moves a list from one service to another without losing a to-do', async (): Promise<void> => {
    await bed.service.createTodo(list.id, { title: 'Milk' });
    await bed.engine.link({ listId: list.id, service: TodoSyncService.MicrosoftTodo, remoteListId: 'remote-list-1' });
    bed.tick();
    bed.microsoft.edit('remote-50', { title: 'Added on the phone' });
    bed.tick();
    const moved: TodoList = await bed.engine.move({ listId: list.id, service: TodoSyncService.AppleReminders });
    expect(moved.link?.service).toBe(TodoSyncService.AppleReminders);
    expect([...bed.apple.items.values()].map((item: RemoteTodo): string => item.title).sort()).toEqual([
      'Added on the phone',
      'Milk',
    ]);
    expect(await titles()).toEqual(['Milk', 'Added on the phone']);
  });

  it('imports a service’s list into a new linked list, and unlinks keeping every to-do', async (): Promise<void> => {
    bed.microsoft.edit('remote-7', { title: 'Passport', due: { date: '2026-12-01' } });
    bed.tick();
    const imported: TodoList = await bed.engine.importRemote({
      service: TodoSyncService.MicrosoftTodo,
      remoteListId: 'remote-list-1',
    });
    expect(imported).toMatchObject({ name: 'Groceries', link: { remoteListId: 'remote-list-1' } });
    const unlinked: TodoList = await bed.engine.unlink(imported.id);
    expect(unlinked.link).toBeUndefined();
    expect((await bed.service.listTodos({ listId: imported.id }))[0]).toMatchObject({
      title: 'Passport',
      due: { date: '2026-12-01' },
    });
  });
});
