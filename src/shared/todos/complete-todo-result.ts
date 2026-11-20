import type { Todo } from './todo';

/**
 * A to-do after it was completed, and the next one when it repeats.
 */
export interface CompleteTodoResult {
  readonly todo: Todo;
  readonly next?: Todo | undefined;
}
