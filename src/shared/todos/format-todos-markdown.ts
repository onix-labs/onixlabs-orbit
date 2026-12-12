import type { ExportedTodoList } from './exported-todo-list';
import { formatRepeatCode } from './format-repeat-code';
import type { Todo } from './todo';
import { TodoPriority } from './todo-priority';

/**
 * Writes lists as Markdown checklists: a heading per list, a `- [ ]` item per to-do, its steps
 * nested under it, its notes quoted, and anything else in a `{…}` block at the end of its line.
 * @param lists The lists and their to-dos.
 * @returns Returns the file's text.
 */
export function formatTodosMarkdown(lists: ReadonlyArray<ExportedTodoList>): string {
  const lines: Array<string> = [];
  for (const { list, todos } of lists) {
    lines.push(`# ${list.name}`, '');
    for (const todo of [...todos].sort((first: Todo, second: Todo): number => first.order - second.order)) {
      const details: string = describe(todo);
      const box: string = todo.completedAt === undefined && !todo.isArchived ? '[ ]' : '[x]';
      lines.push(`- ${box} ${todo.title.replaceAll('\n', ' ')}${details === '' ? '' : ` {${details}}`}`);
      for (const step of todo.steps) {
        lines.push(`  - ${step.isCompleted ? '[x]' : '[ ]'} ${step.title.replaceAll('\n', ' ')}`);
      }
      for (const line of todo.notes === '' ? [] : todo.notes.split('\n')) {
        lines.push(`  > ${line}`);
      }
    }
    lines.push('');
  }
  return `${lines.join('\n').trimEnd()}\n`;
}

function describe(todo: Todo): string {
  const parts: Array<string> = [];
  if (todo.due !== undefined) {
    parts.push(`due: ${[todo.due.date, todo.due.time, todo.due.timeZone].filter(Boolean).join(' ')}`);
  }
  if (todo.startDate !== undefined) {
    parts.push(`starts: ${todo.startDate}`);
  }
  if (todo.reminderAt !== undefined) {
    parts.push(`remind: ${todo.reminderAt}`);
  }
  if (todo.repeat !== undefined) {
    parts.push(`repeat: ${formatRepeatCode(todo.repeat)}`);
  }
  if (todo.priority !== TodoPriority.None) {
    parts.push(`priority: ${todo.priority}`);
  }
  if (todo.isFlagged) {
    parts.push('flagged');
  }
  if (todo.completedAt !== undefined) {
    parts.push(`completed: ${todo.completedAt}`);
  }
  if (todo.tags.length > 0) {
    parts.push(`tags: ${todo.tags.join(' ')}`);
  }
  return parts.join(', ');
}
