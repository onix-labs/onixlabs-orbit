/**
 * What the user chose to do with a change that did not reach their account.
 */
export enum UnsentResolution {
  /** Send a refused change again. */
  Retry = 'retry',
  /** Give up a refused change and show the account's version. */
  Discard = 'discard',
  /** After a clash: send the user's version over the account's. */
  KeepMine = 'keep-mine',
  /** After a clash: keep the account's version. */
  KeepTheirs = 'keep-theirs',
}
