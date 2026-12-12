import type { RepeatRule } from './repeat-rule';
import type { TodoDue } from './todo-due';
import type { TodoListId } from './todo-list-id';
import type { TodoPriority } from './todo-priority';
import type { TodoSectionId } from './todo-section-id';
import type { TodoStepChange } from './todo-step-change';

/**
 * What to change in a to-do. A missing field is left alone; `null` clears a field that may be
 * empty (it survives JSON, which agents speak, where `undefined` would not).
 */
export interface TodoChanges {
  readonly title?: string | undefined;
  readonly notes?: string | undefined;
  readonly due?: TodoDue | null | undefined;
  /** The day it becomes relevant, as `YYYY-MM-DD`; `null` makes it relevant now. */
  readonly startDate?: string | null | undefined;
  readonly reminderAt?: string | null | undefined;
  readonly repeat?: RepeatRule | null | undefined;
  readonly priority?: TodoPriority | undefined;
  readonly isFlagged?: boolean | undefined;
  /** Moves the to-do to another list (and out of its section). */
  readonly listId?: TodoListId | undefined;
  /** Moves the to-do under a section of its list; `null` takes it out of any section. */
  readonly sectionId?: TodoSectionId | null | undefined;
  readonly tags?: ReadonlyArray<string> | undefined;
  /** The whole new checklist, in order. */
  readonly steps?: ReadonlyArray<TodoStepChange> | undefined;
}
