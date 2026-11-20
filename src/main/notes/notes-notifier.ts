import { OrbitPartName } from '@shared/actions/orbit-part-name';
import { notesChangedContract } from '@shared/ipc/contracts/notes-changed-contract';
import type { Note } from '@shared/notes/note';
import type { NoteId } from '@shared/notes/note-id';

import type { OrbitEvents } from '../events/orbit-events';
import type { EventPublisher } from '../ipc/event-publisher';

/**
 * Tells windows when notes change, and agents when a note is saved. Agents hear only of saves the
 * user made on purpose (saving, or leaving the note), never of each autosave while typing.
 */
export class NotesNotifier {
  public constructor(
    private readonly events: EventPublisher,
    private readonly orbitEvents: OrbitEvents,
  ) {}

  public changed(noteId: NoteId | undefined): void {
    this.events.publish(notesChangedContract, { noteId });
  }

  public saved(note: Note, occurredAt: string): void {
    this.orbitEvents.post({
      part: OrbitPartName.Notes,
      kind: 'notes.note-saved',
      subjectKey: note.id,
      summary: `Saved the note "${note.title}"`,
      details: {
        noteId: note.id,
        title: note.title,
        notebookId: note.notebookId ?? null,
        tags: [...note.tags],
        wordCount: note.wordCount,
      },
      occurredAt,
    });
  }
}
