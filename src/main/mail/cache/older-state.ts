/**
 * How far back a folder's mail has been fetched.
 */
export interface OlderState {
  /** Where its next older page starts, once one has been fetched. */
  readonly cursor: string | undefined;
  /** Whether its oldest mail has been fetched. */
  readonly isDone: boolean;
  /** Its oldest message kept, as an ISO date and time. */
  readonly oldest: string | undefined;
}
