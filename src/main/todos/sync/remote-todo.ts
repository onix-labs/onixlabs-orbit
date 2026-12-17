import type { RepeatRule } from '@shared/todos/repeat-rule';
import type { TodoDue } from '@shared/todos/todo-due';
import type { TodoPriority } from '@shared/todos/todo-priority';

import type { RemoteTodoStep } from './remote-todo-step';

/**
 * A to-do as an outside service holds it, in Orbit's terms. Only the fields in the provider's
 * `fields` are meaningful; there, a missing value means the service has none.
 */
export interface RemoteTodo {
  readonly remoteId: string;
  /** When the service last changed it, as an ISO 8601 instant. */
  readonly updatedAt: string;
  readonly title: string;
  readonly notes?: string | undefined;
  readonly due?: TodoDue | undefined;
  readonly reminderAt?: string | undefined;
  readonly repeat?: RepeatRule | undefined;
  readonly priority?: TodoPriority | undefined;
  /** For a service that keeps only whether the priority is high ({@link TodoField.HighPriority}). */
  readonly isHighPriority?: boolean | undefined;
  readonly isFlagged?: boolean | undefined;
  readonly completedAt?: string | undefined;
  readonly tags?: ReadonlyArray<string> | undefined;
  readonly steps?: ReadonlyArray<RemoteTodoStep> | undefined;
}
