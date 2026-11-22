import { notesLinksRenamedContract } from '@shared/ipc/contracts/notes-links-renamed-contract';
import type { LinksRenamed } from '@shared/notes/links-renamed';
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
  private readonly listeners: Set<() => void> = new Set<() => void>();

  public constructor(
    private readonly events: EventPublisher,
    private readonly orbitEvents: OrbitEvents,
  ) {}

  /** Hears of every change, as windows do (the plain-file copy follows them). */
  public listen(listener: () => void): void {
    this.listeners.add(listener);
  }

  public changed(noteId: NoteId | undefined): void {
    this.events.publish(notesChangedContract, { noteId });
    for (const listener of this.listeners) {
      listener();
    }
  }

  /** Tells windows a rename brought the links to a note up to date, so they can offer Undo. */
  public linksRenamed(renamed: LinksRenamed): void {
    this.events.publish(notesLinksRenamedContract, renamed);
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
