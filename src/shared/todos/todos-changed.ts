/**
 * Tells windows that to-dos or lists changed (by an agent, a sync or a reminder), so they reload.
 */
export interface TodosChanged {
  readonly changedAt: string;
}
