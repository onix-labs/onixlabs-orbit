import type { Todo } from '@shared/todos/todo';

import type { FieldTimes } from '../field-times';

/**
 * A to-do after a sync weighed the service's copy against Orbit's.
 */
export interface MergedTodo {
  readonly todo: Todo;
  readonly fieldTimes: FieldTimes;
  /** Whether the service's copy changed anything. */
  readonly isChanged: boolean;
}
