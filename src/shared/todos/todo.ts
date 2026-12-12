import type { RepeatRule } from './repeat-rule';
import type { TodoDue } from './todo-due';
import type { TodoId } from './todo-id';
import type { TodoListId } from './todo-list-id';
import type { TodoPriority } from './todo-priority';
import type { TodoSectionId } from './todo-section-id';
import type { TodoSource } from './todo-source';
import type { TodoStep } from './todo-step';

/**
 * One to-do, as Orbit keeps it. Orbit always has its own copy, whether or not the list is linked
 * to an outside service.
 */
export interface Todo {
  readonly id: TodoId;
  readonly listId: TodoListId;
  /** The section of its list it sits under; none for the to-dos above every section. */
  readonly sectionId?: TodoSectionId | undefined;
  readonly title: string;
  readonly notes: string;
  readonly due?: TodoDue | undefined;
  /**
   * The day it becomes relevant, as `YYYY-MM-DD`. Until then it stays out of Today, Overdue and
   * Upcoming, and waits in Anytime.
   */
  readonly startDate?: string | undefined;
  /** When to remind, as an ISO 8601 instant. */
  readonly reminderAt?: string | undefined;
  readonly repeat?: RepeatRule | undefined;
  readonly priority: TodoPriority;
  readonly isFlagged: boolean;
  /** When it was done, as an ISO 8601 instant; none while it is open. */
  readonly completedAt?: string | undefined;
  /**
   * Deleted at the linked service by an older Orbit, which kept such to-dos completed and out of
   * the way. Orbit now deletes them, so only to-dos from then carry it.
   */
  readonly isArchived: boolean;
  /** Its place in its list; smaller comes first. */
  readonly order: number;
  readonly steps: ReadonlyArray<TodoStep>;
  readonly tags: ReadonlyArray<string>;
  /** The email or web page it was made from, if it was. */
  readonly source?: TodoSource | undefined;
  readonly createdAt: string;
  readonly updatedAt: string;
}
