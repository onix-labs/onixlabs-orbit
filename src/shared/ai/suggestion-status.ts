/**
 * Where a suggestion stands.
 */
export enum SuggestionStatus {
  Open = 'open',
  /** Accepted, and its action is waiting for approval or running. */
  Running = 'running',
  Done = 'done',
  Failed = 'failed',
  Dismissed = 'dismissed',
}
