import type { RepeatRule } from './repeat-rule';
import type { TodoDue } from './todo-due';
import type { TodoPriority } from './todo-priority';
import type { TodoStepDraft } from './todo-step-draft';

/**
 * A new to-do, before Orbit gives it an id: what quick add, an agent or an import provides.
 */
export interface TodoDraft {
  readonly title: string;
  readonly notes?: string | undefined;
  readonly due?: TodoDue | undefined;
  readonly reminderAt?: string | undefined;
  readonly repeat?: RepeatRule | undefined;
  readonly priority?: TodoPriority | undefined;
  readonly isFlagged?: boolean | undefined;
  readonly completedAt?: string | undefined;
  readonly tags?: ReadonlyArray<string> | undefined;
  readonly steps?: ReadonlyArray<TodoStepDraft> | undefined;
}
