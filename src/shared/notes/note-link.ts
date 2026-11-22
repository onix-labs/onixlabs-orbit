import type { NoteId } from './note-id';

/**
 * A note a `[[link]]` can point at: its id and title.
 */
export interface NoteLink {
  readonly id: NoteId;
  readonly title: string;
  /** Its notebook, or the start of its text: what tells two notes with one title apart. */
  readonly detail?: string | undefined;
}
