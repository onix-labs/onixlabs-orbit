/**
 * How a list of notes is ordered. Pinned notes always come first in the everyday list.
 */
export enum NoteSort {
  /** Most recently changed first. */
  Updated = 'updated',
  /** Most recently created first. */
  Created = 'created',
  /** By title, A to Z. */
  Title = 'title',
}
