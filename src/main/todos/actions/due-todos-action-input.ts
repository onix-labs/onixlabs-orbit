/**
 * The input of `todos.list-due-todos`: a span of days, both included.
 */
export interface DueTodosActionInput {
  /** The first day, as `YYYY-MM-DD`. */
  readonly from: string;
  /** The last day, as `YYYY-MM-DD`. */
  readonly to: string;
}
