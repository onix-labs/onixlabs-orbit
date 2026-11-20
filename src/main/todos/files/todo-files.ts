import type { TodoFileFormat } from '@shared/todos/todo-file-format';

import type { OpenedTodoFile } from './opened-todo-file';

/**
 * Asks the user where to save an export and which file to import, behind an abstraction so
 * exports and imports are tested without dialogs or a disk.
 */
export abstract class TodoFiles {
  /**
   * @param suggestedName The file name to offer.
   * @param format The format, for the dialog's file types.
   * @param content The file's text.
   * @returns Returns the saved file's name, or `undefined` when the user cancelled.
   */
  public abstract save(suggestedName: string, format: TodoFileFormat, content: string): Promise<string | undefined>;

  /**
   * @param format The format, for the dialog's file types.
   * @returns Returns the picked file, or `undefined` when the user cancelled.
   */
  public abstract open(format: TodoFileFormat): Promise<OpenedTodoFile | undefined>;
}
