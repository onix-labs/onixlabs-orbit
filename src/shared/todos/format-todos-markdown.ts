import type { ExportedTodoList } from './exported-todo-list';
import { formatRepeatCode } from './format-repeat-code';
import type { Todo } from './todo';
import type { TodoSection } from './todo-section';
import { TodoPriority } from './todo-priority';

/**
 * Writes lists as Markdown checklists: a heading per list, a `- [ ]` item per to-do, its steps
 * nested under it, its notes quoted, and anything else in a `{…}` block at the end of its line.
 * A list's sections are `##` headings under it.
 * @param lists The lists and their to-dos.
 * @returns Returns the file's text.
 */
export function formatTodosMarkdown(lists: ReadonlyArray<ExportedTodoList>): string {
  const lines: Array<string> = [];
  for (const { list, sections, todos } of lists) {
    lines.push(`# ${list.name}`, '');
    const ordered: ReadonlyArray<Todo> = [...todos].sort(
      (first: Todo, second: Todo): number => first.order - second.order,
    );
    const groups: ReadonlyArray<[string | undefined, ReadonlyArray<Todo>]> = [
      [
        undefined,
        ordered.filter(
          (todo: Todo): boolean =>
            !(sections ?? []).some((section: TodoSection): boolean => section.id === todo.sectionId),
        ),
      ],
      ...[...(sections ?? [])]
        .sort((first: TodoSection, second: TodoSection): number => first.order - second.order)
        .map((section: TodoSection): [string | undefined, ReadonlyArray<Todo>] => [
          section.name,
          ordered.filter((todo: Todo): boolean => todo.sectionId === section.id),
        ]),
    ];
    for (const [heading, grouped] of groups) {
      if (heading !== undefined) {
        lines.push('', `## ${heading}`, '');
      }
      writeTodos(lines, grouped);
    }
    lines.push('');
  }
  return `${lines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trimEnd()}\n`;
}

function writeTodos(lines: Array<string>, todos: ReadonlyArray<Todo>): void {
  for (const todo of todos) {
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
