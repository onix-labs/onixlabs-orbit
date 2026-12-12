import { escapeCsvCell } from './escape-csv-cell';
import type { ExportedTodoList } from './exported-todo-list';
import { formatRepeatCode } from './format-repeat-code';
import type { Todo } from './todo';
import type { TodoStep } from './todo-step';
import { todosCsvColumns } from './todos-csv-columns';

/**
 * Writes lists as CSV, one row per to-do.
 * @param lists The lists and their to-dos.
 * @returns Returns the file's text.
 */
export function formatTodosCsv(lists: ReadonlyArray<ExportedTodoList>): string {
  const lines: Array<string> = [todosCsvColumns.join(',')];
  for (const { list, todos } of lists) {
    for (const todo of [...todos].sort((first: Todo, second: Todo): number => first.order - second.order)) {
      const cells: ReadonlyArray<string> = [
        list.name,
        todo.title,
        todo.notes,
        todo.due?.date ?? '',
        todo.due?.time ?? '',
        todo.due?.timeZone ?? '',
        todo.startDate ?? '',
        todo.reminderAt ?? '',
        todo.repeat === undefined ? '' : formatRepeatCode(todo.repeat),
        todo.priority,
        todo.isFlagged ? 'true' : 'false',
        todo.completedAt ?? '',
        todo.tags.join(' '),
        todo.steps.map((step: TodoStep): string => `${step.isCompleted ? '[x]' : '[ ]'} ${step.title}`).join('\n'),
      ];
      lines.push(cells.map(escapeCsvCell).join(','));
    }
  }
  return `${lines.join('\r\n')}\r\n`;
}
