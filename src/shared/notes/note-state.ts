/**
 * Where a note is in its life. Trashed notes keep their place for 30 days, then go for good.
 */
export enum NoteState {
  Active = 'active',
  Archived = 'archived',
  Trashed = 'trashed',
}
