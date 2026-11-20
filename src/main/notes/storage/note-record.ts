import type { NoteId } from '@shared/notes/note-id';
import type { NoteState } from '@shared/notes/note-state';
import type { NotebookId } from '@shared/notes/notebook-id';

/**
 * Everything stored about a note that is not worked out from its body: the store derives the
 * title, preview, word count, search entry and links from these when it saves.
 */
export interface NoteRecord {
  readonly id: NoteId;
  readonly notebookId: NotebookId | undefined;
  readonly customTitle: string;
  readonly body: string;
  readonly tags: ReadonlyArray<string>;
  readonly isPinned: boolean;
  readonly state: NoteState;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly trashedAt: string | undefined;
}
