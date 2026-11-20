import { TodoFileFormat } from '@shared/todos/todo-file-format';

/**
 * Each format's file extensions, the first being the one exports use.
 */
export const todoFileExtensions: Readonly<Record<TodoFileFormat, ReadonlyArray<string>>> = {
  [TodoFileFormat.Json]: ['json'],
  [TodoFileFormat.Csv]: ['csv'],
  [TodoFileFormat.Markdown]: ['md', 'markdown', 'txt'],
};
