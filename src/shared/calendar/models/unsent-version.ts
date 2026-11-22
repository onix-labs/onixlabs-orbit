/**
 * One side of a change that did not reach the account, as the user is shown it.
 */
export interface UnsentVersion {
  readonly title: string;
  readonly start: string;
  readonly end: string;
  readonly isAllDay: boolean;
  readonly location: string;
}
