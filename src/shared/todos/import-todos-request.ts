import type { TodoFileFormat } from './todo-file-format';

/**
 * Reads to-dos from a file the user picks, into new lists.
 */
export interface ImportTodosRequest {
  readonly format: TodoFileFormat;
}
