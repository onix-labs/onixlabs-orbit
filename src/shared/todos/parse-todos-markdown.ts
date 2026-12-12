import type { ZodSafeParseResult } from 'zod';

import type { ImportedTodoList } from './imported-todo-list';
import { parseRepeatCode } from './parse-repeat-code';
import type { RepeatRule } from './repeat-rule';
import type { TodoDraft } from './todo-draft';
import { todoDraftSchema } from './todo-draft-schema';
import type { TodoDue } from './todo-due';
import type { TodoStepDraft } from './todo-step-draft';
import { toTodoPriority } from './to-todo-priority';

/** A to-do being read, before its check. */
interface DraftInProgress {
  title: string;
  isDone: boolean;
  details: string;
  section: string | undefined;
  steps: Array<TodoStepDraft>;
  notes: Array<string>;
}

/** A list being read. */
interface ListInProgress {
  readonly name: string;
  /** The heading level that started it; none for to-dos before any heading. */
  readonly level: number;
  readonly sections: Array<string>;
  readonly todos: Array<DraftInProgress>;
}

/**
 * Reads Markdown checklists: Orbit's own export, or any notes with `- [ ]` items, `-`, `*` or `1.`
 * bullets, or plain lines (as when a list is pasted from another app). `#` headings start a new
 * list, and deeper headings under one start a section of it; indented items are steps of the item
 * above, and indented `>` lines its notes.
 * @param text The file's text.
 * @param fallbackName The list name for items before the first heading.
 * @param importedAt When, as an ISO 8601 instant: the completion time of ticked items that carry none.
 * @returns Returns the lists that have at least one to-do.
 */
export function parseTodosMarkdown(
  text: string,
  fallbackName: string,
  importedAt: string,
): ReadonlyArray<ImportedTodoList> {
  const lists: Array<ListInProgress> = [];
  let current: ListInProgress | undefined = undefined;
  let section: string | undefined = undefined;
  for (const rawLine of text.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const line: string = rawLine.replace(/\t/g, '    ');
    if (line.trim() === '' || /^\s*(```|---|\*\*\*)\s*$/.test(line)) {
      continue;
    }
    const heading: RegExpExecArray | null = /^(#{1,6})\s+(.+?)\s*#*$/.exec(line);
    if (heading?.[2] !== undefined) {
      const level: number = heading[1]?.length ?? 1;
      if (current !== undefined && current.level > 0 && level > current.level) {
        section = heading[2].trim();
        current.sections.push(section);
      } else {
        current = { name: heading[2].trim(), level, sections: [], todos: [] };
        section = undefined;
        lists.push(current);
      }
      continue;
    }
    if (current === undefined) {
      current = { name: fallbackName, level: 0, sections: [], todos: [] };
      lists.push(current);
    }
    const isIndented: boolean = /^\s{2,}/.test(line);
    const parent: DraftInProgress | undefined = current.todos.at(-1);
    const quote: RegExpExecArray | null = /^\s*>\s?(.*)$/.exec(line);
    if (quote !== null) {
      parent?.notes.push(quote[1] ?? '');
      continue;
    }
    const item: RegExpExecArray | null = /^\s*(?:[-*+]|\d+[.)])\s+(?:\[([ xX])\]\s+)?(.*)$/.exec(line);
    const body: string = (item?.[2] ?? line).trim();
    const isDone: boolean = item?.[1] === 'x' || item?.[1] === 'X';
    if (isIndented && parent !== undefined && item !== null) {
      parent.steps.push({ title: body, isCompleted: isDone });
    } else if (isIndented && parent !== undefined) {
      parent.notes.push(body);
    } else {
      const details: RegExpExecArray | null = /^(.*?)\s+\{([^{}]*)\}$/.exec(body);
      current.todos.push({
        title: (details?.[1] ?? body).trim(),
        isDone,
        details: details?.[2] ?? '',
        section,
        steps: [],
        notes: [],
      });
    }
  }
  return lists
    .filter((list: ListInProgress): boolean => list.todos.length > 0)
    .map((list: ListInProgress): ImportedTodoList => ({
      name: list.name,
      sections: [...new Set<string>(list.sections)],
      todos: list.todos
        .map((item: DraftInProgress): TodoDraft | undefined => toDraft(item, importedAt))
        .filter((draft: TodoDraft | undefined): draft is TodoDraft => draft !== undefined),
    }));
}

function toDraft(item: DraftInProgress, importedAt: string): TodoDraft | undefined {
  if (item.title === '') {
    return undefined;
  }
  const fields: Map<string, string> = new Map<string, string>();
  for (const part of item.details.split(',')) {
    const [key, ...rest]: ReadonlyArray<string> = part.split(':');
    if (key !== undefined && key.trim() !== '') {
      fields.set(key.trim().toLowerCase(), rest.join(':').trim());
    }
  }
  const [date, time, timeZone]: ReadonlyArray<string | undefined> = (fields.get('due') ?? '').split(' ');
  const due: TodoDue | undefined = date === undefined || date === '' ? undefined : { date, time, timeZone };
  const repeat: RepeatRule | undefined =
    fields.get('repeat') === undefined ? undefined : parseRepeatCode(fields.get('repeat') ?? '');
  const priority: string = fields.get('priority') ?? '';
  const doneAt: string | undefined = item.isDone ? importedAt : undefined;
  const candidate: TodoDraft = {
    title: item.title,
    notes: item.notes.join('\n'),
    due,
    startDate: fields.get('starts'),
    reminderAt: fields.get('remind'),
    repeat,
    priority: toTodoPriority(priority),
    isFlagged: fields.has('flagged'),
    completedAt: fields.get('completed') ?? doneAt,
    tags: (fields.get('tags') ?? '').split(/\s+/).filter(Boolean),
    steps: item.steps,
    section: item.section,
  };
  // Details another app wrote in braces may not be Orbit's; the title and steps are kept anyway.
  const checked: ZodSafeParseResult<TodoDraft> = todoDraftSchema.safeParse(candidate);
  if (checked.success) {
    return checked.data;
  }
  const title: string = item.details === '' ? item.title : `${item.title} {${item.details}}`;
  return { title, notes: candidate.notes, steps: item.steps, completedAt: doneAt, section: item.section };
}
