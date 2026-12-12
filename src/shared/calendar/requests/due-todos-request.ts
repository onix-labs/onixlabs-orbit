/**
 * The days to list due to-dos for, both included.
 */
export interface DueTodosRequest {
  /** The first day, as `YYYY-MM-DD`. */
  readonly from: string;
  /** The last day, as `YYYY-MM-DD`. */
  readonly to: string;
}
