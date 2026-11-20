import { randomUUID } from 'node:crypto';

import { isNoteId } from '@shared/notes/is-note-id';
import type { NoteId } from '@shared/notes/note-id';

/**
 * Makes a new, unique note id.
 * @returns Returns the id.
 */
export function createNoteId(): NoteId {
  const id: string = `note-${randomUUID()}`;
  if (!isNoteId(id)) {
    throw new Error('A new note id did not have the expected shape.');
  }
  return id;
}
