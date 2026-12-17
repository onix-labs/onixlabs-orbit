import { addDays } from '@shared/todos/add-days';
import { countSmartLists } from '@shared/todos/count-smart-lists';
import { daysBetween } from '@shared/todos/days-between';
import type { CompleteTodoResult } from '@shared/todos/complete-todo-result';
import { createTodoId } from '@shared/todos/create-todo-id';
import { createTodoListId } from '@shared/todos/create-todo-list-id';
import { createTodoSectionId } from '@shared/todos/create-todo-section-id';
import { createTodoStepId } from '@shared/todos/create-todo-step-id';
import type { CreateTodoListRequest } from '@shared/todos/create-todo-list-request';
import { defaultReminderAt } from '@shared/todos/default-reminder-at';
import { dueInstant } from '@shared/todos/due-instant';
import type { ExportedTodoList } from '@shared/todos/exported-todo-list';
import type { ImportTodosResult } from '@shared/todos/import-todos-result';
import type { ImportedTodoList } from '@shared/todos/imported-todo-list';
import { isAfterRepeatEnd } from '@shared/todos/is-after-repeat-end';
import { isTodoOpen } from '@shared/todos/is-todo-open';
import { localDateOf } from '@shared/todos/local-date-of';
import { nextOccurrence } from '@shared/todos/next-occurrence';
import type { RepeatRule } from '@shared/todos/repeat-rule';
import { selectTodos } from '@shared/todos/select-todos';
import type { Todo } from '@shared/todos/todo';
import type { TodoChanges } from '@shared/todos/todo-changes';
import type { TodoDraft } from '@shared/todos/todo-draft';
import type { TodoDue } from '@shared/todos/todo-due';
import type { TodoId } from '@shared/todos/todo-id';
import type { TodoList } from '@shared/todos/todo-list';
import { TodoListColour } from '@shared/todos/todo-list-colour';
import type { TodoListId } from '@shared/todos/todo-list-id';
import type { TodoListLink } from '@shared/todos/todo-list-link';
import type { TodoListSummary } from '@shared/todos/todo-list-summary';
import { TodoPriority } from '@shared/todos/todo-priority';
import type { TodoQuery } from '@shared/todos/todo-query';
import type { TodoReminderSettings } from '@shared/todos/todo-reminder-settings';
import type { TodoSection } from '@shared/todos/todo-section';
import type { TodoSectionId } from '@shared/todos/todo-section-id';
import type { UpdateTodoSectionRequest } from '@shared/todos/update-todo-section-request';
import type { SnoozeChoice } from '@shared/todos/snooze-choice';
import { snoozeUntil } from '@shared/todos/snooze-until';
import type { TodoStep } from '@shared/todos/todo-step';
import type { TodoStepChange } from '@shared/todos/todo-step-change';
import type { TodoStepDraft } from '@shared/todos/todo-step-draft';
import type { TodosOverview } from '@shared/todos/todos-overview';
import type { UpdateTodoListRequest } from '@shared/todos/update-todo-list-request';

import type { Clock } from './clock/clock';
import type { FieldTimes } from './field-times';
import type { TodoSyncProviders } from './sync/todo-sync-providers';
import { TodoField } from './todo-field';
import { TodoListNotFoundError } from './todo-list-not-found-error';
import { TodoNotFoundError } from './todo-not-found-error';
import { TodoSectionNotFoundError } from './todo-section-not-found-error';
import type { TodoStore } from './todo-store';
import type { TodosChangedCallback } from './todos-changed-callback';

const allFields: ReadonlyArray<TodoField> = Object.values(TodoField);
const colours: ReadonlyArray<TodoListColour> = Object.values(TodoListColour);

/**
 * What can be done with Orbit's lists and to-dos, for the screens and for agents alike. Every
 * change is written to Orbit's own copy first, so everything works offline; a linked list pushes
 * it on its next sync.
 */
export class TodoService {
  public constructor(
    private readonly store: TodoStore,
    private readonly clock: Clock,
    private readonly providers: TodoSyncProviders,
    private readonly changed: TodosChangedCallback,
    private readonly reminderDefaults: () => TodoReminderSettings,
  ) {}

  public today(): string {
    return localDateOf(this.clock.now());
  }

  public async overview(): Promise<TodosOverview> {
    const [lists, todos, sections]: [ReadonlyArray<TodoList>, ReadonlyArray<Todo>, ReadonlyArray<TodoSection>] =
      await Promise.all([this.store.listLists(), this.store.listTodos(), this.store.listSections()]);
    return {
      sections,
      lists: lists.map((list: TodoList): TodoListSummary => ({
        ...list,
        openCount: todos.filter((todo: Todo): boolean => todo.listId === list.id && isTodoOpen(todo)).length,
      })),
      counts: countSmartLists(todos, this.today()),
      tags: [
        ...new Set<string>(todos.filter(isTodoOpen).flatMap((todo: Todo): ReadonlyArray<string> => todo.tags)),
      ].sort(),
    };
  }

  public async lists(): Promise<ReadonlyArray<TodoList>> {
    return this.store.listLists();
  }

  public async listTodos(query: TodoQuery): Promise<ReadonlyArray<Todo>> {
    return selectTodos(await this.store.listTodos(query.listId), query, this.today());
  }

  public async getTodo(todoId: TodoId): Promise<Todo> {
    const todo: Todo | undefined = await this.store.getTodo(todoId);
    if (todo === undefined) {
      throw new TodoNotFoundError(todoId);
    }
    return todo;
  }

  public async createList(request: CreateTodoListRequest): Promise<TodoList> {
    const lists: ReadonlyArray<TodoList> = await this.store.listLists();
    const now: string = this.clock.now().toISOString();
    const list: TodoList = {
      id: createTodoListId(),
      name: request.name.trim(),
      colour: request.colour ?? colours[lists.length % colours.length] ?? TodoListColour.Blue,
      icon: request.icon ?? 'list',
      order: lists.reduce((top: number, item: TodoList): number => Math.max(top, item.order + 1), 0),
      createdAt: now,
      updatedAt: now,
    };
    await this.store.saveList(list);
    this.changed([list.id]);
    return list;
  }

  public async updateList(request: UpdateTodoListRequest): Promise<TodoList> {
    const list: TodoList = await this.getList(request.listId);
    const updated: TodoList = {
      ...list,
      name: request.name?.trim() ?? list.name,
      colour: request.colour ?? list.colour,
      icon: request.icon ?? list.icon,
      updatedAt: this.clock.now().toISOString(),
    };
    await this.store.saveList(updated);
    this.changed([list.id]);
    return updated;
  }

  /** Deletes a list and its to-dos from Orbit. A linked service's copy is left alone. */
  public async deleteList(listId: TodoListId): Promise<void> {
    await this.getList(listId);
    await this.store.deleteList(listId);
    this.changed([listId]);
  }

  public async reorderLists(listIds: ReadonlyArray<TodoListId>): Promise<void> {
    await this.store.reorderLists(listIds, this.clock.now().toISOString());
    this.changed(listIds);
  }

  /** Adds a section at the end of a list. */
  public async createSection(listId: TodoListId, name: string): Promise<TodoSection> {
    await this.getList(listId);
    const existing: ReadonlyArray<TodoSection> = await this.store.listSections(listId);
    const now: string = this.clock.now().toISOString();
    const section: TodoSection = {
      id: createTodoSectionId(),
      listId,
      name: name.trim(),
      order: existing.reduce((top: number, item: TodoSection): number => Math.max(top, item.order + 1), 0),
      isFolded: false,
      createdAt: now,
      updatedAt: now,
    };
    await this.store.saveSection(section);
    this.changed([listId]);
    return section;
  }

  public async updateSection(request: UpdateTodoSectionRequest): Promise<TodoSection> {
    const section: TodoSection = await this.getSection(request.sectionId);
    const updated: TodoSection = {
      ...section,
      name: request.name?.trim() ?? section.name,
      isFolded: request.isFolded ?? section.isFolded,
      updatedAt: this.clock.now().toISOString(),
    };
    await this.store.saveSection(updated);
    this.changed([section.listId]);
    return updated;
  }

  /** Deletes a section; its to-dos stay in the list, above every section. */
  public async deleteSection(sectionId: TodoSectionId): Promise<void> {
    const section: TodoSection = await this.getSection(sectionId);
    await this.store.deleteSection(sectionId);
    this.changed([section.listId]);
  }

  public async reorderSections(sectionIds: ReadonlyArray<TodoSectionId>): Promise<void> {
    const sections: ReadonlyArray<TodoSection> = await Promise.all(
      sectionIds.map(async (sectionId: TodoSectionId): Promise<TodoSection> => this.getSection(sectionId)),
    );
    await this.store.reorderSections(sectionIds, this.clock.now().toISOString());
    this.changed([...new Set<TodoListId>(sections.map((section: TodoSection): TodoListId => section.listId))]);
  }

  public async createTodo(listId: TodoListId, draft: TodoDraft): Promise<Todo> {
    await this.getList(listId);
    const now: string = this.clock.now().toISOString();
    const drafted: Todo = this.fromDraft(listId, draft, await this.store.nextOrder(listId), now);
    // A to-do given a due day or time reminds by default, unless the draft chose its own reminder
    // or none (`null`).
    const todo: Todo =
      draft.reminderAt === undefined
        ? { ...drafted, reminderAt: defaultReminderAt(drafted.due, this.reminderDefaults()) }
        : drafted;
    await this.store.saveTodo(todo, this.allFieldsAt(now), true);
    this.changed([listId]);
    return todo;
  }

  public async updateTodo(todoId: TodoId, changes: TodoChanges): Promise<Todo> {
    const todo: Todo = await this.getTodo(todoId);
    const isMoving: boolean = changes.listId !== undefined && changes.listId !== todo.listId;
    if (changes.listId !== undefined && isMoving) {
      await this.getList(changes.listId);
    }
    const sectionId: TodoSectionId | undefined =
      changes.sectionId === undefined ? (isMoving ? undefined : todo.sectionId) : (changes.sectionId ?? undefined);
    if (sectionId !== undefined) {
      const section: TodoSection = await this.getSection(sectionId);
      if (section.listId !== (changes.listId ?? todo.listId)) {
        throw new TodoSectionNotFoundError(sectionId);
      }
    }
    const now: string = this.clock.now().toISOString();
    const updated: Todo = {
      ...todo,
      listId: changes.listId ?? todo.listId,
      sectionId,
      title: changes.title?.trim() ?? todo.title,
      notes: changes.notes ?? todo.notes,
      due: changes.due === undefined ? todo.due : (changes.due ?? undefined),
      startDate: changes.startDate === undefined ? todo.startDate : (changes.startDate ?? undefined),
      reminderAt: this.reminderAfter(todo, changes),
      repeat: changes.repeat === undefined ? todo.repeat : (changes.repeat ?? undefined),
      priority: changes.priority ?? todo.priority,
      isFlagged: changes.isFlagged ?? todo.isFlagged,
      tags: changes.tags === undefined ? todo.tags : [...new Set<string>(changes.tags)],
      steps: changes.steps === undefined ? todo.steps : changes.steps.map(this.toStep),
      order:
        changes.listId !== undefined && changes.listId !== todo.listId
          ? await this.store.nextOrder(changes.listId)
          : todo.order,
      updatedAt: now,
    };
    const fieldTimes: FieldTimes = await this.touched(todoId, this.changedFields(changes), now);
    await this.store.saveTodo(updated, fieldTimes, true, todo.listId);
    this.changed([...new Set<TodoListId>([todo.listId, updated.listId])]);
    return updated;
  }

  /**
   * Marks a to-do done or open. Completing a repeating to-do makes its next occurrence, unless the
   * list's linked service makes it itself (Microsoft To Do does), when the next sync brings it.
   */
  public async completeTodo(todoId: TodoId, isCompleted: boolean): Promise<CompleteTodoResult> {
    const todo: Todo = await this.getTodo(todoId);
    if (isCompleted === (todo.completedAt !== undefined)) {
      return { todo };
    }
    const now: string = this.clock.now().toISOString();
    const updated: Todo = {
      ...todo,
      completedAt: isCompleted ? now : undefined,
      isArchived: isCompleted ? todo.isArchived : false,
      updatedAt: now,
    };
    await this.store.saveTodo(updated, await this.touched(todoId, [TodoField.Completed], now), true);
    if (!isCompleted && todo.repeat !== undefined && todo.completedAt !== undefined) {
      await this.removeSpawnedNext(todo, todo.completedAt);
    }
    let next: Todo | undefined = undefined;
    if (isCompleted && todo.repeat !== undefined && !(await this.repeatsAtService(todo.listId))) {
      next = await this.nextOf(todo, now);
    }
    this.changed([todo.listId]);
    return { todo: updated, next };
  }

  public async deleteTodo(todoId: TodoId): Promise<void> {
    const todo: Todo = await this.getTodo(todoId);
    await this.store.deleteTodo(todo, this.clock.now().toISOString(), true);
    this.changed([todo.listId]);
  }

  public async reorderTodos(todoIds: ReadonlyArray<TodoId>): Promise<void> {
    await this.store.reorderTodos(todoIds, this.clock.now().toISOString());
    const todos: ReadonlyArray<Todo> = await Promise.all(
      todoIds.map(async (id: TodoId): Promise<Todo> => this.getTodo(id)),
    );
    this.changed([...new Set<TodoListId>(todos.map((todo: Todo): TodoListId => todo.listId))]);
  }

  /**
   * Renames a tag on every to-do that has it, in every list; renaming onto a tag already in use
   * merges the two. Linked lists push the change on their next sync.
   */
  public async renameTag(from: string, to: string): Promise<void> {
    await this.retag(from, (tags: ReadonlyArray<string>): ReadonlyArray<string> => [
      ...new Set<string>(tags.map((tag: string): string => (tag === from ? to : tag))),
    ]);
  }

  /** Takes a tag off every to-do that has it; the to-dos stay. */
  public async deleteTag(tag: string): Promise<void> {
    await this.retag(tag, (tags: ReadonlyArray<string>): ReadonlyArray<string> =>
      tags.filter((candidate: string): boolean => candidate !== tag),
    );
  }

  /** Moves a to-do's reminder on, from a notification's Snooze. */
  public async snooze(todoId: TodoId, choice: SnoozeChoice): Promise<Todo> {
    const reminderAt: string = snoozeUntil(choice, this.clock.now(), this.reminderDefaults()).toISOString();
    return this.updateTodo(todoId, { reminderAt });
  }

  public async exportLists(listId?: TodoListId): Promise<ReadonlyArray<ExportedTodoList>> {
    const lists: ReadonlyArray<TodoList> = await this.store.listLists();
    const picked: ReadonlyArray<TodoList> =
      listId === undefined ? lists : lists.filter((list: TodoList): boolean => list.id === listId);
    if (listId !== undefined && picked.length === 0) {
      throw new TodoListNotFoundError(listId);
    }
    return Promise.all(
      picked.map(async (list: TodoList): Promise<ExportedTodoList> => ({
        list,
        sections: await this.store.listSections(list.id),
        todos: await this.store.listTodos(list.id),
      })),
    );
  }

  /** Adds each imported list as a new Orbit list, never merging into an existing one. */
  public async importLists(imported: ReadonlyArray<ImportedTodoList>): Promise<ImportTodosResult> {
    let todoCount: number = 0;
    const listIds: Array<TodoListId> = [];
    for (const source of imported) {
      const list: TodoList = await this.createList({
        name: source.name.slice(0, 200) || 'Imported',
        colour: source.colour,
        icon: source.icon,
      });
      const sections: Map<string, TodoSectionId> = new Map<string, TodoSectionId>();
      const names: ReadonlyArray<string> = [
        ...new Set<string>([
          ...(source.sections ?? []),
          ...source.todos.flatMap((draft: TodoDraft): ReadonlyArray<string> =>
            draft.section === undefined ? [] : [draft.section],
          ),
        ]),
      ];
      for (const name of names) {
        sections.set(name, (await this.createSection(list.id, name.slice(0, 200))).id);
      }
      const now: string = this.clock.now().toISOString();
      for (const [index, draft] of source.todos.entries()) {
        const todo: Todo = this.fromDraft(list.id, draft, index, now);
        const sectionId: TodoSectionId | undefined =
          draft.section === undefined ? undefined : sections.get(draft.section);
        await this.store.saveTodo({ ...todo, sectionId }, this.allFieldsAt(now), true);
        todoCount += 1;
      }
      listIds.push(list.id);
    }
    this.changed(listIds);
    return { isImported: imported.length > 0, listCount: imported.length, todoCount };
  }

  private async retag(tag: string, change: (tags: ReadonlyArray<string>) => ReadonlyArray<string>): Promise<void> {
    const tagged: ReadonlyArray<Todo> = (await this.store.listTodos()).filter((todo: Todo): boolean =>
      todo.tags.includes(tag),
    );
    const now: string = this.clock.now().toISOString();
    for (const todo of tagged) {
      await this.store.saveTodo(
        { ...todo, tags: change(todo.tags), updatedAt: now },
        await this.touched(todo.id, [TodoField.Tags], now),
        true,
      );
    }
    if (tagged.length > 0) {
      this.changed([...new Set<TodoListId>(tagged.map((todo: Todo): TodoListId => todo.listId))]);
    }
  }

  /** Makes the next occurrence of a repeating to-do, unless its repeat has ended. */
  private async nextOf(todo: Todo, now: string): Promise<Todo | undefined> {
    const due: TodoDue = todo.due ?? { date: this.today() };
    const rule: RepeatRule | undefined = todo.repeat;
    if (rule === undefined) {
      return undefined;
    }
    let nextDue: TodoDue = nextOccurrence(due, rule);
    // A to-do done late shouldn't come back already overdue: skip occurrences that have passed.
    for (let guard: number = 0; nextDue.date < this.today() && guard < 1000; guard++) {
      nextDue = nextOccurrence(nextDue, rule);
    }
    if (isAfterRepeatEnd(rule, nextDue.date)) {
      return undefined;
    }
    const shift: number = dueInstant(nextDue).getTime() - dueInstant(due).getTime();
    const next: Todo = {
      ...todo,
      id: createTodoId(),
      due: nextDue,
      // The next one waits the same number of days before its due day as this one did.
      startDate:
        todo.startDate === undefined ? undefined : addDays(todo.startDate, daysBetween(due.date, nextDue.date)),
      reminderAt:
        todo.reminderAt === undefined ? undefined : new Date(Date.parse(todo.reminderAt) + shift).toISOString(),
      completedAt: undefined,
      isArchived: false,
      order: await this.store.nextOrder(todo.listId),
      steps: todo.steps.map((step: TodoStep): TodoStep => ({ ...step, id: createTodoStepId(), isCompleted: false })),
      createdAt: now,
      updatedAt: now,
    };
    await this.store.saveTodo(next, this.allFieldsAt(now), true);
    // The next one keeps the files, as it keeps the steps.
    await this.store.copyAttachments(todo.id, next.id, now);
    return next;
  }

  /**
   * Reopening a repeating to-do takes back the next occurrence completing it made, so there are not
   * two. Only an untouched one: made at that moment from this to-do, still open, never changed.
   */
  private async removeSpawnedNext(todo: Todo, completedAt: string): Promise<void> {
    const repeat: string = JSON.stringify(todo.repeat);
    const spawned: ReadonlyArray<Todo> = (await this.store.listTodos(todo.listId)).filter(
      (candidate: Todo): boolean =>
        candidate.id !== todo.id &&
        candidate.title === todo.title &&
        candidate.completedAt === undefined &&
        candidate.createdAt === completedAt &&
        candidate.updatedAt === completedAt &&
        JSON.stringify(candidate.repeat) === repeat,
    );
    for (const next of spawned) {
      await this.store.deleteTodo(next, this.clock.now().toISOString(), true);
    }
  }

  private async repeatsAtService(listId: TodoListId): Promise<boolean> {
    const link: TodoListLink | undefined = await this.store.getLink(listId);
    return link !== undefined && (this.providers.find(link.service)?.managesRepeats ?? false);
  }

  /**
   * The reminder after a change. A reminder the user set, or removed, stays as it is when only the
   * due day moves; a default reminder (or none, on a to-do that had no due day) follows the due day.
   */
  private reminderAfter(todo: Todo, changes: TodoChanges): string | undefined {
    if (changes.reminderAt !== undefined) {
      return changes.reminderAt ?? undefined;
    }
    if (changes.due === undefined) {
      return todo.reminderAt;
    }
    const settings: TodoReminderSettings = this.reminderDefaults();
    const wasDefault: boolean = todo.reminderAt === defaultReminderAt(todo.due, settings);
    return wasDefault ? defaultReminderAt(changes.due ?? undefined, settings) : todo.reminderAt;
  }

  private fromDraft(listId: TodoListId, draft: TodoDraft, order: number, now: string): Todo {
    return {
      id: createTodoId(),
      listId,
      title: draft.title.trim(),
      notes: draft.notes ?? '',
      due: draft.due,
      startDate: draft.startDate,
      reminderAt: draft.reminderAt ?? undefined,
      repeat: draft.repeat,
      priority: draft.priority ?? TodoPriority.None,
      isFlagged: draft.isFlagged ?? false,
      completedAt: draft.completedAt,
      isArchived: false,
      order,
      steps: (draft.steps ?? []).map((step: TodoStepDraft): TodoStep => ({
        id: createTodoStepId(),
        title: step.title.trim(),
        isCompleted: step.isCompleted ?? false,
      })),
      tags: [...new Set<string>(draft.tags ?? [])],
      ...(draft.source === undefined ? {} : { source: draft.source }),
      createdAt: now,
      updatedAt: now,
    };
  }

  private readonly toStep: (step: TodoStepChange) => TodoStep = (step: TodoStepChange): TodoStep => ({
    id: step.id ?? createTodoStepId(),
    title: step.title.trim(),
    isCompleted: step.isCompleted,
  });

  private changedFields(changes: TodoChanges): ReadonlyArray<TodoField> {
    const fields: Array<TodoField> = [];
    const pairs: ReadonlyArray<[unknown, TodoField]> = [
      [changes.title, TodoField.Title],
      [changes.notes, TodoField.Notes],
      [changes.due, TodoField.Due],
      [changes.reminderAt, TodoField.Reminder],
      [changes.repeat, TodoField.Repeat],
      [changes.priority, TodoField.Priority],
      [changes.priority, TodoField.HighPriority],
      [changes.isFlagged, TodoField.Flagged],
      [changes.tags, TodoField.Tags],
      [changes.steps, TodoField.Steps],
    ];
    for (const [value, field] of pairs) {
      if (value !== undefined) {
        fields.push(field);
      }
    }
    return fields;
  }

  private async touched(todoId: TodoId, fields: ReadonlyArray<TodoField>, now: string): Promise<FieldTimes> {
    const times: Partial<Record<TodoField, string>> = { ...(await this.store.getFieldTimes(todoId)) };
    for (const field of fields) {
      times[field] = now;
    }
    return times;
  }

  private allFieldsAt(now: string): FieldTimes {
    return Object.fromEntries(allFields.map((field: TodoField): [TodoField, string] => [field, now]));
  }

  private async getSection(sectionId: TodoSectionId): Promise<TodoSection> {
    const section: TodoSection | undefined = await this.store.getSection(sectionId);
    if (section === undefined) {
      throw new TodoSectionNotFoundError(sectionId);
    }
    return section;
  }

  private async getList(listId: TodoListId): Promise<TodoList> {
    const list: TodoList | undefined = await this.store.getList(listId);
    if (list === undefined) {
      throw new TodoListNotFoundError(listId);
    }
    return list;
  }
}
