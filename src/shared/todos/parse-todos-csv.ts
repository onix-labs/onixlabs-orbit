import type { ZodSafeParseResult } from 'zod';

import type { ImportedTodoList } from './imported-todo-list';
import { parseCsvRows } from './parse-csv-rows';
import { parseRepeatCode } from './parse-repeat-code';
import type { TodoDraft } from './todo-draft';
import { todoDraftSchema } from './todo-draft-schema';
import { TodoFileError } from './todo-file-error';
import type { TodoStepDraft } from './todo-step-draft';
import { toTodoPriority } from './to-todo-priority';

/**
 * Reads CSV to-dos: Orbit's own export, or any file with a `title` column (other columns are
 * optional and read by name).
 * @param text The file's text.
 * @param fallbackName The list name for rows without a `list` column.
 * @returns Returns the lists, in the order they first appear.
 * @throws TodoFileError when there is no `title` column.
 */
export function parseTodosCsv(text: string, fallbackName: string): ReadonlyArray<ImportedTodoList> {
  const [header, ...rows]: ReadonlyArray<ReadonlyArray<string>> = parseCsvRows(text);
  const columns: ReadonlyArray<string> = (header ?? []).map((name: string): string =>
    name.trim().toLowerCase().replaceAll(' ', '_'),
  );
  if (!columns.includes('title')) {
    throw new TodoFileError('The CSV file has no "title" column.');
  }
  const lists: Map<string, Array<TodoDraft>> = new Map<string, Array<TodoDraft>>();
  for (const row of rows) {
    const cell: (name: string) => string = (name: string): string => unescape(row[columns.indexOf(name)] ?? '').trim();
    const draft: TodoDraft | undefined = toDraft(cell);
    if (draft !== undefined) {
      const name: string = cell('list') === '' ? fallbackName : cell('list');
      lists.set(name, [...(lists.get(name) ?? []), draft]);
    }
  }
  return [...lists.entries()].map(([name, todos]: [string, Array<TodoDraft>]): ImportedTodoList => ({
    name,
    sections: [
      ...new Set<string>(
        todos.flatMap((todo: TodoDraft): ReadonlyArray<string> => (todo.section === undefined ? [] : [todo.section])),
      ),
    ],
    todos,
  }));
}

function toDraft(cell: (name: string) => string): TodoDraft | undefined {
  const date: string = cell('due_date');
  const priority: string = cell('priority').toLowerCase();
  const repeat: string = cell('repeat');
  const candidate: TodoDraft = {
    title: cell('title'),
    notes: cell('notes'),
    due:
      date === '' ? undefined : { date, time: cell('due_time') || undefined, timeZone: cell('time_zone') || undefined },
    startDate: cell('start_date') || undefined,
    reminderAt: cell('reminder_at') || undefined,
    repeat: repeat === '' ? undefined : parseRepeatCode(repeat),
    priority: toTodoPriority(priority),
    isFlagged: ['true', 'yes', '1'].includes(cell('flagged').toLowerCase()),
    completedAt: cell('completed_at') || undefined,
    tags: cell('tags')
      .split(/[\s,]+/)
      .map((tag: string): string => tag.replace(/^#/, ''))
      .filter(Boolean),
    section: cell('section') || undefined,
    steps: cell('steps')
      .split(/\r?\n/)
      .map((line: string): string => line.trim())
      .filter(Boolean)
      .map((line: string): TodoStepDraft => ({
        title: line.replace(/^\[[ xX]\]\s*/, ''),
        isCompleted: /^\[[xX]\]/.test(line),
      })),
  };
  // A row that fails its check (a date in another format, say) still keeps its title.
  const checked: ZodSafeParseResult<TodoDraft> = todoDraftSchema.safeParse(candidate);
  if (checked.success) {
    return checked.data;
  }
  return candidate.title === '' ? undefined : { title: candidate.title, notes: candidate.notes };
}

// Undoes the `'` that the export puts before cells a spreadsheet would run as formulas.
function unescape(value: string): string {
  return /^'[=+\-@\t\r]/.test(value) ? value.slice(1) : value;
}
