/**
 * A step to add to a to-do.
 */
export interface TodoStepDraft {
  readonly title: string;
  readonly isCompleted?: boolean | undefined;
}
