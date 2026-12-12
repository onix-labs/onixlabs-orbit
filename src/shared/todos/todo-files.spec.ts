import { describe, expect, it } from 'vitest';

import { createTodoId } from './create-todo-id';
import { createTodoListId } from './create-todo-list-id';
import { createTodoStepId } from './create-todo-step-id';
import type { ExportedTodoList } from './exported-todo-list';
import { formatTodosCsv } from './format-todos-csv';
import { formatTodosJson } from './format-todos-json';
import { formatTodosMarkdown } from './format-todos-markdown';
import type { ImportedTodoList } from './imported-todo-list';
import { parseTodosCsv } from './parse-todos-csv';
import { parseTodosJson } from './parse-todos-json';
import { parseTodosMarkdown } from './parse-todos-markdown';
import { RepeatFrequency } from './repeat-frequency';
import type { Todo } from './todo';
import type { TodoDraft } from './todo-draft';
import { TodoFileError } from './todo-file-error';
import { TodoListColour } from './todo-list-colour';
import type { TodoListId } from './todo-list-id';
import { TodoPriority } from './todo-priority';
import { createTodoSectionId } from './create-todo-section-id';
import type { TodoSectionId } from './todo-section-id';
import { todoToDraft } from './todo-to-draft';

function never(): never {
  throw new Error('The sample list is missing.');
}
import { Weekday } from './weekday';

const listId: TodoListId = createTodoListId();
const at: string = '2026-11-20T09:00:00.000Z';

const rich: Todo = {
  id: createTodoId(),
  listId,
  title: 'Pay "council" tax, online',
  notes: 'Reference 1234\nSecond line',
  due: { date: '2026-12-01', time: '17:30', timeZone: 'Europe/London' },
  startDate: '2026-11-25',
  reminderAt: '2026-12-01T16:30:00.000Z',
  repeat: { frequency: RepeatFrequency.Weekly, interval: 2, weekdays: [Weekday.Monday, Weekday.Thursday] },
  priority: TodoPriority.High,
  isFlagged: true,
  isArchived: false,
  order: 0,
  steps: [
    { id: createTodoStepId(), title: 'Find the letter', isCompleted: true },
    { id: createTodoStepId(), title: 'Pay', isCompleted: false },
  ],
  tags: ['home', 'money'],
  createdAt: at,
  updatedAt: at,
};

const done: Todo = {
  ...rich,
  id: createTodoId(),
  title: '=SUM(A1)',
  notes: '',
  due: undefined,
  startDate: undefined,
  reminderAt: undefined,
  repeat: undefined,
  priority: TodoPriority.None,
  isFlagged: false,
  completedAt: '2026-11-19T10:00:00.000Z',
  order: 1,
  steps: [],
  tags: [],
};

const lists: ReadonlyArray<ExportedTodoList> = [
  {
    list: {
      id: listId,
      name: 'Home',
      colour: TodoListColour.Teal,
      icon: 'home',
      order: 0,
      createdAt: at,
      updatedAt: at,
    },
    todos: [done, rich],
  },
];

function drafts(imported: ReadonlyArray<ImportedTodoList>): ReadonlyArray<TodoDraft> {
  return imported.flatMap((list: ImportedTodoList): ReadonlyArray<TodoDraft> => list.todos);
}

describe('to-do files', (): void => {
  it('round-trips JSON with every field', (): void => {
    const imported: ReadonlyArray<ImportedTodoList> = parseTodosJson(formatTodosJson(lists, at));
    expect(imported).toEqual([
      {
        name: 'Home',
        colour: TodoListColour.Teal,
        icon: 'home',
        sections: [],
        todos: [todoToDraft(rich), todoToDraft(done)],
      },
    ]);
  });

  it('round-trips a list’s sections in JSON, by name', (): void => {
    const sectionId: TodoSectionId = createTodoSectionId();
    const withSections: ReadonlyArray<ExportedTodoList> = [
      {
        list: lists[0]?.list ?? never(),
        sections: [
          { id: sectionId, listId, name: 'Paperwork', order: 0, isFolded: true, createdAt: at, updatedAt: at },
        ],
        todos: [{ ...rich, sectionId }, done],
      },
    ];

    const imported: ReadonlyArray<ImportedTodoList> = parseTodosJson(formatTodosJson(withSections, at));

    expect(imported[0]?.sections).toEqual(['Paperwork']);
    expect(drafts(imported).map((draft: TodoDraft): string | undefined => draft.section)).toEqual([
      'Paperwork',
      undefined,
    ]);
  });

  it('writes sections as Markdown headings and a CSV column, and reads them back', (): void => {
    const sectionId: TodoSectionId = createTodoSectionId();
    const withSections: ReadonlyArray<ExportedTodoList> = [
      {
        list: lists[0]?.list ?? never(),
        sections: [
          { id: sectionId, listId, name: 'Paperwork', order: 0, isFolded: false, createdAt: at, updatedAt: at },
        ],
        todos: [{ ...rich, sectionId }, done],
      },
    ];

    const markdown: string = formatTodosMarkdown(withSections);
    expect(markdown).toContain('## Paperwork');
    const fromMarkdown: ReadonlyArray<ImportedTodoList> = parseTodosMarkdown(markdown, 'Imported', at);
    expect(fromMarkdown.map((list: ImportedTodoList): string => list.name)).toEqual(['Home']);
    expect(fromMarkdown[0]?.sections).toEqual(['Paperwork']);
    expect(drafts(fromMarkdown).map((draft: TodoDraft): string | undefined => draft.section)).toEqual([
      undefined,
      'Paperwork',
    ]);

    const fromCsv: ReadonlyArray<ImportedTodoList> = parseTodosCsv(formatTodosCsv(withSections), 'Imported');
    expect(fromCsv[0]?.sections).toEqual(['Paperwork']);
    expect(drafts(fromCsv).map((draft: TodoDraft): string | undefined => draft.section)).toEqual([
      'Paperwork',
      undefined,
    ]);
  });

  it('refuses JSON that is not an Orbit export', (): void => {
    expect((): unknown => parseTodosJson('{"lists": []}')).toThrow(TodoFileError);
    expect((): unknown => parseTodosJson('nope')).toThrow(TodoFileError);
  });

  it('round-trips CSV, with quotes, commas, line breaks and formula-looking cells', (): void => {
    const csv: string = formatTodosCsv(lists);
    expect(csv).toContain(`,'=SUM(A1),`);
    const imported: ReadonlyArray<ImportedTodoList> = parseTodosCsv(csv, 'Imported');
    expect(imported.map((list: ImportedTodoList): string => list.name)).toEqual(['Home']);
    expect(drafts(imported)).toEqual([
      {
        title: rich.title,
        notes: rich.notes,
        due: rich.due,
        startDate: rich.startDate,
        reminderAt: rich.reminderAt,
        repeat: rich.repeat,
        priority: TodoPriority.High,
        isFlagged: true,
        tags: ['home', 'money'],
        steps: [
          { title: 'Find the letter', isCompleted: true },
          { title: 'Pay', isCompleted: false },
        ],
      },
      {
        title: '=SUM(A1)',
        notes: '',
        priority: TodoPriority.None,
        isFlagged: false,
        completedAt: done.completedAt,
        tags: [],
        steps: [],
      },
    ]);
  });

  it('reads another app’s CSV by column name, and refuses one without titles', (): void => {
    expect(drafts(parseTodosCsv('Title,Due Date\nBread,2026-11-21\n', 'Shopping'))).toEqual([
      { title: 'Bread', notes: '', due: { date: '2026-11-21' }, isFlagged: false, tags: [], steps: [] },
    ]);
    expect((): unknown => parseTodosCsv('name\nBread\n', 'Shopping')).toThrow(TodoFileError);
  });

  it('round-trips Markdown checklists', (): void => {
    const markdown: string = formatTodosMarkdown(lists);
    expect(markdown).toContain('- [ ] Pay "council" tax, online {due: 2026-12-01 17:30 Europe/London');
    expect(markdown).toContain('  - [x] Find the letter');
    const imported: ReadonlyArray<ImportedTodoList> = parseTodosMarkdown(markdown, 'Imported', at);
    expect(imported[0]?.name).toBe('Home');
    expect(drafts(imported)).toEqual([
      {
        title: rich.title,
        notes: rich.notes,
        due: rich.due,
        startDate: rich.startDate,
        reminderAt: rich.reminderAt,
        repeat: rich.repeat,
        priority: TodoPriority.High,
        isFlagged: true,
        tags: ['home', 'money'],
        steps: [
          { title: 'Find the letter', isCompleted: true },
          { title: 'Pay', isCompleted: false },
        ],
      },
      {
        title: '=SUM(A1)',
        notes: '',
        isFlagged: false,
        completedAt: done.completedAt,
        tags: [],
        steps: [],
      },
    ]);
  });

  it('reads a pasted plain list, as from the Alexa app', (): void => {
    const imported: ReadonlyArray<ImportedTodoList> = parseTodosMarkdown(
      'Milk\n* Eggs\n1. Bread\n- [x] Tea\n',
      'Shopping',
      at,
    );
    expect(imported).toHaveLength(1);
    expect(imported[0]?.name).toBe('Shopping');
    expect(drafts(imported).map((draft: TodoDraft): string => draft.title)).toEqual(['Milk', 'Eggs', 'Bread', 'Tea']);
    expect(drafts(imported)[3]?.completedAt).toBe(at);
  });
});
