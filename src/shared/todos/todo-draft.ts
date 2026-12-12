import type { RepeatRule } from './repeat-rule';
import type { TodoDue } from './todo-due';
import type { TodoPriority } from './todo-priority';
import type { TodoSource } from './todo-source';
import type { TodoStepDraft } from './todo-step-draft';

/**
 * A new to-do, before Orbit gives it an id: what quick add, an agent or an import provides.
 */
export interface TodoDraft {
  readonly title: string;
  readonly notes?: string | undefined;
  readonly due?: TodoDue | undefined;
  /** The day it becomes relevant, as `YYYY-MM-DD`. */
  readonly startDate?: string | undefined;
  /** When to remind; none given means the default reminder for its due day, `null` means none. */
  readonly reminderAt?: string | null | undefined;
  readonly repeat?: RepeatRule | undefined;
  readonly priority?: TodoPriority | undefined;
  readonly isFlagged?: boolean | undefined;
  readonly completedAt?: string | undefined;
  readonly tags?: ReadonlyArray<string> | undefined;
  readonly steps?: ReadonlyArray<TodoStepDraft> | undefined;
  /** The name of the section it sits under, when a list is imported with its sections. */
  readonly section?: string | undefined;
  /** The email or web page it is made from. */
  readonly source?: TodoSource | undefined;
}
