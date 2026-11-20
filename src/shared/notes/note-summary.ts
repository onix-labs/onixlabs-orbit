import type { NoteId } from './note-id';
import type { NoteState } from './note-state';
import type { NotebookId } from './notebook-id';

/**
 * A note as a list shows it: everything but the body.
 */
export interface NoteSummary {
  readonly id: NoteId;
  readonly notebookId: NotebookId | undefined;
  /** The title to show: the one typed, else the first heading, else the first line. */
  readonly title: string;
  /** The start of the text without Markdown, or the matching words when searching. */
  readonly preview: string;
  readonly tags: ReadonlyArray<string>;
  readonly isPinned: boolean;
  readonly state: NoteState;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly trashedAt: string | undefined;
  readonly wordCount: number;
}
