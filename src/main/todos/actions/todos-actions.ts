import { ActionEffect } from '@shared/actions/action-effect';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { CompleteTodoResult } from '@shared/todos/complete-todo-result';
import { repeatRuleSchema } from '@shared/todos/repeat-rule-schema';
import { SmartListKind } from '@shared/todos/smart-list-kind';
import type { Todo } from '@shared/todos/todo';
import { todoDraftSchema } from '@shared/todos/todo-draft-schema';
import { todoDueSchema } from '@shared/todos/todo-due-schema';
import type { TodoList } from '@shared/todos/todo-list';
import type { TodoListId } from '@shared/todos/todo-list-id';
import type { TodoListSummary } from '@shared/todos/todo-list-summary';
import { TodoPriority } from '@shared/todos/todo-priority';
import type { TodoQuery } from '@shared/todos/todo-query';
import type { TodoRequest } from '@shared/todos/todo-request';
import { todoTagSchema } from '@shared/todos/todo-tag-schema';
import type { UpdateTodoRequest } from '@shared/todos/update-todo-request';
import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ActionRegistry } from '../../actions/action-registry';
import { TodoListNotFoundError } from '../todo-list-not-found-error';
import type { TodoService } from '../todo-service';
import type { CompleteTodoActionInput } from './complete-todo-action-input';
import type { CreateTodoActionInput } from './create-todo-action-input';
import type { DueTodosActionInput } from './due-todos-action-input';
import type { NoActionInput } from './no-action-input';
import type { ReadTodoOutput } from './read-todo-output';
import { selectDueTodos } from './select-due-todos';
import { todoIdTextSchema } from './todo-id-text-schema';
import { todoListIdTextSchema } from './todo-list-id-text-schema';
import { todoStepIdTextSchema } from './todo-step-id-text-schema';

/** The most to-dos `todos.list-todos` answers with, to keep an agent's context small. */
const listLimit: number = 200;

/** The most to-dos `todos.list-due-todos` answers with: a month on the calendar rarely holds more. */
const dueLimit: number = 500;
/** The longest span `todos.list-due-todos` takes, about a year and a half. */
const dueSpanDays: number = 550;

const noInput: ZodType<NoActionInput> = z.strictObject({});

const dueInput: ZodType<DueTodosActionInput> = z
  .strictObject({
    from: z.iso.date().describe('The first day, YYYY-MM-DD.'),
    to: z.iso.date().describe('The last day, YYYY-MM-DD.'),
  })
  .refine(
    (input: DueTodosActionInput): boolean =>
      input.from <= input.to && Date.parse(input.to) - Date.parse(input.from) <= dueSpanDays * 86_400_000,
    { message: `from must not be after to, and the span at most ${String(dueSpanDays)} days.` },
  );

const queryInput: ZodType<TodoQuery> = z.strictObject({
  listId: todoListIdTextSchema.optional(),
  smartList: z
    .enum(SmartListKind)
    .optional()
    .describe(
      'today (overdue included), overdue, tomorrow, upcoming (tomorrow included), flagged, anytime (no due day, or not started yet), completed or all (open).',
    ),
  search: z.string().max(200).optional().describe('Words that must all appear in the title, notes, tags or steps.'),
  tag: todoTagSchema.optional(),
});

const createInput: ZodType<CreateTodoActionInput> = z.strictObject({
  listId: todoListIdTextSchema.optional().describe('The list; the first list when missing.'),
  todo: todoDraftSchema,
});

const updateInput: ZodType<UpdateTodoRequest> = z.strictObject({
  todoId: todoIdTextSchema,
  changes: z.strictObject({
    title: z.string().trim().min(1).max(1000).optional(),
    notes: z.string().max(100_000).optional(),
    due: todoDueSchema.nullable().optional().describe('null clears it.'),
    reminderAt: z.iso.datetime({ offset: true }).nullable().optional().describe('null clears it.'),
    repeat: repeatRuleSchema.nullable().optional().describe('null stops it repeating.'),
    priority: z.enum(TodoPriority).optional(),
    isFlagged: z.boolean().optional(),
    listId: todoListIdTextSchema.optional().describe('Moves it to another list.'),
    tags: z.array(todoTagSchema).max(50).optional(),
    steps: z
      .array(
        z.strictObject({
          id: todoStepIdTextSchema.optional(),
          title: z.string().trim().min(1).max(1000),
          isCompleted: z.boolean(),
        }),
      )
      .max(500)
      .optional()
      .describe('The whole new checklist, in order; keep the ids of steps that stay.'),
  }),
});

const completeInput: ZodType<CompleteTodoActionInput> = z.strictObject({
  todoId: todoIdTextSchema,
  isCompleted: z.boolean().optional().describe('false reopens it; true by default.'),
});

const todoInput: ZodType<TodoRequest> = z.strictObject({ todoId: todoIdTextSchema });

/**
 * The to-dos part's actions, for any agent. Creating, changing and completing are ordinary
 * changes the user can undo; deleting always needs the user's approval.
 */
export class TodosActions {
  public constructor(private readonly todos: TodoService) {}

  public register(registry: ActionRegistry): void {
    registry.register<NoActionInput, ReadonlyArray<TodoListSummary>>({
      name: 'todos.list-lists',
      part: OrbitPartName.Todos,
      title: 'List to-do lists',
      description:
        'Lists every to-do list with its id, name, open count and any linked service. Use the id with the other to-do actions.',
      effect: ActionEffect.Read,
      input: noInput,
      run: async (): Promise<ReadonlyArray<TodoListSummary>> => (await this.todos.overview()).lists,
    });
    registry.register<TodoQuery, ReadonlyArray<Todo>>({
      name: 'todos.list-todos',
      part: OrbitPartName.Todos,
      title: 'List to-dos',
      description: `Lists to-dos: one list's (by listId, open and done), or a smart list's (today, upcoming, flagged, completed, all open), optionally narrowed by search words or a tag. Answers with at most ${String(listLimit)}.`,
      effect: ActionEffect.Read,
      input: queryInput,
      run: async (query: TodoQuery): Promise<ReadonlyArray<Todo>> =>
        (await this.todos.listTodos(query)).slice(0, listLimit),
    });
    registry.register<TodoRequest, ReadTodoOutput>({
      name: 'todos.read-todo',
      part: OrbitPartName.Todos,
      title: 'Read to-do',
      description:
        'Reads one to-do in full: its title, list, notes, due day and time, reminder, repeat, priority, flag, tags, steps and source.',
      effect: ActionEffect.Read,
      input: todoInput,
      run: async (input: TodoRequest): Promise<ReadTodoOutput> => this.readTodo(input),
    });
    registry.register<DueTodosActionInput, ReadonlyArray<Todo>>({
      name: 'todos.list-due-todos',
      part: OrbitPartName.Todos,
      title: 'List due to-dos',
      description: `Lists the open to-dos due on the days from one date to another (both included, YYYY-MM-DD), in the order they are due, from every list. Answers with at most ${String(dueLimit)}.`,
      effect: ActionEffect.Read,
      input: dueInput,
      run: async (input: DueTodosActionInput): Promise<ReadonlyArray<Todo>> =>
        selectDueTodos(await this.todos.listTodos({}), input.from, input.to).slice(0, dueLimit),
    });
    registry.register<CreateTodoActionInput, Todo>({
      name: 'todos.create-todo',
      part: OrbitPartName.Todos,
      title: 'Create to-do',
      description:
        'Adds a to-do to a list (the first list when no listId is given), with optional notes, due day and time (due.date YYYY-MM-DD, due.time HH:MM), reminder, repeat, priority, flag, tags, steps and source (the email or web page it was made from, which the user can open from the to-do). Answers with the new to-do.',
      effect: ActionEffect.Change,
      input: createInput,
      run: async (input: CreateTodoActionInput): Promise<Todo> =>
        this.todos.createTodo(input.listId ?? (await this.firstListId()), input.todo),
    });
    registry.register<UpdateTodoRequest, Todo>({
      name: 'todos.update-todo',
      part: OrbitPartName.Todos,
      title: 'Update to-do',
      description:
        'Changes a to-do: only the fields given change; null clears due, reminderAt or repeat. Answers with the to-do as it now is.',
      effect: ActionEffect.Change,
      input: updateInput,
      run: async (input: UpdateTodoRequest): Promise<Todo> => this.todos.updateTodo(input.todoId, input.changes),
    });
    registry.register<CompleteTodoActionInput, CompleteTodoResult>({
      name: 'todos.complete-todo',
      part: OrbitPartName.Todos,
      title: 'Complete to-do',
      description:
        'Marks a to-do done (or open again with isCompleted false). A repeating to-do gets its next occurrence, which the answer includes as next.',
      effect: ActionEffect.Change,
      input: completeInput,
      run: async (input: CompleteTodoActionInput): Promise<CompleteTodoResult> =>
        this.todos.completeTodo(input.todoId, input.isCompleted ?? true),
    });
    registry.register<TodoRequest, TodoRequest>({
      name: 'todos.delete-todo',
      part: OrbitPartName.Todos,
      title: 'Delete to-do',
      description: 'Deletes a to-do for good, from Orbit and from its list’s linked service. Prefer completing it.',
      effect: ActionEffect.Delete,
      input: todoInput,
      run: async (input: TodoRequest): Promise<TodoRequest> => {
        await this.todos.deleteTodo(input.todoId);
        return input;
      },
    });
  }

  private async readTodo(input: TodoRequest): Promise<ReadTodoOutput> {
    const todo: Todo = await this.todos.getTodo(input.todoId);
    const lists: ReadonlyArray<TodoList> = await this.todos.lists();
    return { ...todo, listName: lists.find((list: TodoList): boolean => list.id === todo.listId)?.name ?? '' };
  }

  private async firstListId(): Promise<TodoListId> {
    const lists: ReadonlyArray<TodoList> = await this.todos.lists();
    const first: TodoList | undefined = lists[0];
    if (first === undefined) {
      throw new TodoListNotFoundError('(none: create a list first)');
    }
    return first.id;
  }
}
