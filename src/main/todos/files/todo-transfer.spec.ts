import type { ExportTodosResult } from '@shared/todos/export-todos-result';
import { TodoFileError } from '@shared/todos/todo-file-error';
import { TodoFileFormat } from '@shared/todos/todo-file-format';
import type { TodoList } from '@shared/todos/todo-list';
import { beforeEach, describe, expect, it } from 'vitest';

import { TodoTestBed } from '../testing/todo-test-bed';
import type { OpenedTodoFile } from './opened-todo-file';
import { TodoFiles } from './todo-files';
import { TodoTransfer } from './todo-transfer';

class FakeFiles extends TodoFiles {
  public readonly saved: Array<[string, TodoFileFormat, string]> = [];
  public toOpen: OpenedTodoFile | undefined = undefined;

  public async save(suggestedName: string, format: TodoFileFormat, content: string): Promise<string | undefined> {
    this.saved.push([suggestedName, format, content]);
    return Promise.resolve(suggestedName);
  }

  public async open(_format: TodoFileFormat): Promise<OpenedTodoFile | undefined> {
    return Promise.resolve(this.toOpen);
  }
}

describe('TodoTransfer', (): void => {
  let bed: TodoTestBed;
  let files: FakeFiles;
  let transfer: TodoTransfer;
  let list: TodoList;

  beforeEach(async (): Promise<void> => {
    bed = await TodoTestBed.create();
    files = new FakeFiles();
    transfer = new TodoTransfer(bed.service, files, bed.clock);
    list = await bed.service.createList({ name: 'Home/Garden' });
    await bed.service.createTodo(list.id, { title: 'Mow', tags: ['garden'] });
  });

  it('exports one list or all of them, with a safe file name', async (): Promise<void> => {
    const result: ExportTodosResult = await transfer.export({ format: TodoFileFormat.Markdown, listId: list.id });
    expect(result).toEqual({ isSaved: true, fileName: 'Home-Garden.md' });
    expect(files.saved[0]?.[2]).toBe('# Home/Garden\n\n- [ ] Mow {tags: garden}\n');
    await transfer.export({ format: TodoFileFormat.Json });
    expect(files.saved[1]?.[0]).toBe('Orbit to-dos 2026-11-20.json');
  });

  it('imports a file into new lists, and does nothing when cancelled', async (): Promise<void> => {
    expect(await transfer.import({ format: TodoFileFormat.Csv })).toEqual({
      isImported: false,
      listCount: 0,
      todoCount: 0,
    });
    files.toOpen = { name: 'alexa-shopping.txt', content: 'Milk\nEggs\n' };
    expect(await transfer.import({ format: TodoFileFormat.Markdown })).toEqual({
      isImported: true,
      listCount: 1,
      todoCount: 2,
    });
    expect((await bed.service.lists()).map((item: TodoList): string => item.name)).toEqual([
      'Home/Garden',
      'alexa-shopping',
    ]);
  });

  it('round-trips through JSON', async (): Promise<void> => {
    await transfer.export({ format: TodoFileFormat.Json });
    files.toOpen = { name: 'backup.json', content: files.saved[0]?.[2] ?? '' };
    await transfer.import({ format: TodoFileFormat.Json });
    const lists: ReadonlyArray<TodoList> = await bed.service.lists();
    expect(lists.map((item: TodoList): string => item.name)).toEqual(['Home/Garden', 'Home/Garden']);
    expect(await bed.service.listTodos({ listId: lists[1]?.id })).toMatchObject([{ title: 'Mow', tags: ['garden'] }]);
  });

  it('refuses a file in the wrong format', async (): Promise<void> => {
    files.toOpen = { name: 'notes.json', content: 'not json' };
    await expect(transfer.import({ format: TodoFileFormat.Json })).rejects.toThrow(TodoFileError);
  });
});
