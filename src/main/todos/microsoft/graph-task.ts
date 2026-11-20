import type { GraphDateTime } from './graph-date-time';
import type { GraphRecurrence } from './graph-recurrence';
import type { GraphTaskBody } from './graph-task-body';

/**
 * A Microsoft To Do task (`todoTask`), as far as Orbit reads it. A task the delta says was removed
 * carries `@removed` and little else.
 */
export interface GraphTask {
  readonly id: string;
  readonly title?: string | undefined;
  readonly body?: GraphTaskBody | null | undefined;
  readonly importance?: string | undefined;
  readonly status?: string | undefined;
  readonly dueDateTime?: GraphDateTime | null | undefined;
  readonly reminderDateTime?: GraphDateTime | null | undefined;
  readonly isReminderOn?: boolean | undefined;
  readonly completedDateTime?: GraphDateTime | null | undefined;
  readonly recurrence?: GraphRecurrence | null | undefined;
  readonly categories?: ReadonlyArray<string> | undefined;
  readonly lastModifiedDateTime?: string | undefined;
  readonly '@removed'?: unknown;
}
