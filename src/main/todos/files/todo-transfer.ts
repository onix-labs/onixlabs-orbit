import type { ExportTodosRequest } from '@shared/todos/export-todos-request';
import type { ExportTodosResult } from '@shared/todos/export-todos-result';
import type { ExportedTodoList } from '@shared/todos/exported-todo-list';
import { formatTodosCsv } from '@shared/todos/format-todos-csv';
import { formatTodosJson } from '@shared/todos/format-todos-json';
import { formatTodosMarkdown } from '@shared/todos/format-todos-markdown';
import type { ImportTodosRequest } from '@shared/todos/import-todos-request';
import type { ImportTodosResult } from '@shared/todos/import-todos-result';
import type { ImportedTodoList } from '@shared/todos/imported-todo-list';
import { localDateOf } from '@shared/todos/local-date-of';
import { parseTodosCsv } from '@shared/todos/parse-todos-csv';
import { parseTodosJson } from '@shared/todos/parse-todos-json';
import { parseTodosMarkdown } from '@shared/todos/parse-todos-markdown';
import { TodoFileFormat } from '@shared/todos/todo-file-format';

import type { Clock } from '../clock/clock';
import type { TodoService } from '../todo-service';
import type { OpenedTodoFile } from './opened-todo-file';
import { todoFileExtensions } from './todo-file-extensions';
import type { TodoFiles } from './todo-files';

/**
 * Exports lists to files and imports them back, so the user's to-dos are never stuck in Orbit.
 */
export class TodoTransfer {
  public constructor(
    private readonly todos: TodoService,
    private readonly files: TodoFiles,
    private readonly clock: Clock,
  ) {}

  public async export(request: ExportTodosRequest): Promise<ExportTodosResult> {
    const lists: ReadonlyArray<ExportedTodoList> = await this.todos.exportLists(request.listId);
    const now: Date = this.clock.now();
    const content: string = this.format(request.format, lists, now.toISOString());
    const base: string =
      request.listId === undefined ? `Orbit to-dos ${localDateOf(now)}` : (lists[0]?.list.name ?? 'Orbit to-dos');
    const fileName: string = `${this.safeName(base)}.${todoFileExtensions[request.format][0] ?? 'txt'}`;
    const saved: string | undefined = await this.files.save(fileName, request.format, content);
    return { isSaved: saved !== undefined, fileName: saved };
  }

  public async import(request: ImportTodosRequest): Promise<ImportTodosResult> {
    const file: OpenedTodoFile | undefined = await this.files.open(request.format);
    if (file === undefined) {
      return { isImported: false, listCount: 0, todoCount: 0 };
    }
    const fallbackName: string = file.name.replace(/\.[^.]+$/, '').trim() || 'Imported';
    const lists: ReadonlyArray<ImportedTodoList> = this.parse(request.format, file.content, fallbackName);
    return this.todos.importLists(lists);
  }

  private format(format: TodoFileFormat, lists: ReadonlyArray<ExportedTodoList>, now: string): string {
    switch (format) {
      case TodoFileFormat.Json:
        return formatTodosJson(lists, now);
      case TodoFileFormat.Csv:
        return formatTodosCsv(lists);
      case TodoFileFormat.Markdown:
        return formatTodosMarkdown(lists);
    }
  }

  private parse(format: TodoFileFormat, content: string, fallbackName: string): ReadonlyArray<ImportedTodoList> {
    switch (format) {
      case TodoFileFormat.Json:
        return parseTodosJson(content);
      case TodoFileFormat.Csv:
        return parseTodosCsv(content, fallbackName);
      case TodoFileFormat.Markdown:
        return parseTodosMarkdown(content, fallbackName, this.clock.now().toISOString());
    }
  }

  // Characters no file system accepts (or that would leave the folder) are replaced.
  private safeName(name: string): string {
    return (
      name
        .replace(/[/\\:*?"<>|\u0000-\u001f]/g, '-')
        .replace(/^\.+/, '')
        .slice(0, 120) || 'Orbit to-dos'
    );
  }
}
