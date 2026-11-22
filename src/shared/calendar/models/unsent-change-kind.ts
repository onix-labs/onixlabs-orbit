/**
 * Why a change the user made has not reached their account.
 */
export enum UnsentChangeKind {
  /** The event changed elsewhere at the same time; the account's version is showing. */
  Conflict = 'conflict',
  /** The account kept refusing it; the user's version is showing, not saved to the account. */
  Failed = 'failed',
}
