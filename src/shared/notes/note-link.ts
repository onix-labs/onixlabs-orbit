import type { NoteId } from './note-id';

/**
 * A note a `[[link]]` can point at: its id and title.
 */
export interface NoteLink {
  readonly id: NoteId;
  readonly title: string;
}
