/**
 * Where the message being written stands, shown quietly in the compose window.
 */
export enum DraftStatus {
  Unsaved = 'unsaved',
  Saving = 'saving',
  /** In the account's Drafts folder. */
  Saved = 'saved',
  /** On this computer only, for now: the account couldn't be reached. */
  SavedHere = 'saved-here',
}
