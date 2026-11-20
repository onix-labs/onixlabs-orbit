import type { Note } from '@shared/notes/note';
import type { UpdateNoteRequest } from '@shared/notes/update-note-request';

/**
 * Sends a draft's changes to be stored, answering the note as stored.
 */
export type DraftSaver = (request: UpdateNoteRequest) => Promise<Note>;
