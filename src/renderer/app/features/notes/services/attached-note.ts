import type { AttachedItem } from '@shared/ai/attached-item';
import { AttachmentKind } from '@shared/ai/attachment-kind';
import type { Note } from '@shared/notes/note';

/**
 * The open note, as the assistant's "Ask" button attaches it to a question.
 * @param note The note in the editor, if any.
 * @returns Returns the item to attach, or `undefined` when no note is open.
 */
export function attachedNote(note: Note | undefined): AttachedItem | undefined {
  return note === undefined
    ? undefined
    : {
        kind: AttachmentKind.Note,
        id: note.id,
        accountId: undefined,
        title: note.title === '' ? 'Untitled' : note.title,
      };
}
