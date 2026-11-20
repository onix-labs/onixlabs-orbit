/**
 * Something the user can do to one download.
 */
export enum DownloadCommand {
  Pause = 'pause',
  Resume = 'resume',
  Cancel = 'cancel',
  Retry = 'retry',
  Open = 'open',
  Reveal = 'reveal',
  Remove = 'remove',
  /** Keep a dangerous file the user was warned about. */
  Keep = 'keep',
  /** Throw away a dangerous file the user was warned about. */
  Discard = 'discard',
}
