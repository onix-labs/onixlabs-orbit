import { readFile, stat, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';

import { TodoFileError } from '@shared/todos/todo-file-error';
import { TodoFileFormat } from '@shared/todos/todo-file-format';
import { app, dialog, type OpenDialogReturnValue, type SaveDialogReturnValue } from 'electron';

import type { OpenedTodoFile } from './opened-todo-file';
import { todoFileExtensions } from './todo-file-extensions';
import { TodoFiles } from './todo-files';

/** The largest file Orbit reads, so a wrong pick can't fill the memory. */
const largestFile: number = 20 * 1024 * 1024;

const names: Readonly<Record<TodoFileFormat, string>> = {
  [TodoFileFormat.Json]: 'Orbit to-dos (JSON)',
  [TodoFileFormat.Csv]: 'Spreadsheet (CSV)',
  [TodoFileFormat.Markdown]: 'Markdown checklist',
};

/**
 * {@link TodoFiles} through Electron's file dialogs, reading and writing asynchronously so the
 * main process never waits on the disk.
 */
export class ElectronTodoFiles extends TodoFiles {
  public async save(suggestedName: string, format: TodoFileFormat, content: string): Promise<string | undefined> {
    const result: SaveDialogReturnValue = await dialog.showSaveDialog({
      title: 'Export to-dos',
      defaultPath: join(app.getPath('documents'), suggestedName),
      filters: [{ name: names[format], extensions: [...todoFileExtensions[format]] }],
    });
    if (result.canceled || result.filePath === '') {
      return undefined;
    }
    await writeFile(result.filePath, content, 'utf8');
    return basename(result.filePath);
  }

  public async open(format: TodoFileFormat): Promise<OpenedTodoFile | undefined> {
    const result: OpenDialogReturnValue = await dialog.showOpenDialog({
      title: 'Import to-dos',
      properties: ['openFile'],
      filters: [{ name: names[format], extensions: [...todoFileExtensions[format]] }],
    });
    const path: string | undefined = result.filePaths[0];
    if (result.canceled || path === undefined) {
      return undefined;
    }
    if ((await stat(path)).size > largestFile) {
      throw new TodoFileError('The file is too large to be a to-do list.');
    }
    return { name: basename(path), content: await readFile(path, 'utf8') };
  }
}
