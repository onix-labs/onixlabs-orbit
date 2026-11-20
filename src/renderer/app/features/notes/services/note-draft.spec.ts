import type { Note } from '@shared/notes/note';
import type { UpdateNoteRequest } from '@shared/notes/update-note-request';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PreviewNotes } from '../../../core/platform/preview-notes';
import { NoteDraft } from './note-draft';
import { SaveState } from './save-state';

describe('NoteDraft', (): void => {
  let notes: PreviewNotes;
  let note: Note;
  let sent: Array<UpdateNoteRequest>;
  let fail: boolean;
  let gate: Promise<void>;

  beforeEach(async (): Promise<void> => {
    vi.useFakeTimers();
    notes = new PreviewNotes(false);
    note = await notes.createNote({ body: 'Start' });
    sent = [];
    fail = false;
    gate = Promise.resolve();
  });

  afterEach((): void => {
    vi.useRealTimers();
  });

  function draft(): NoteDraft {
    return new NoteDraft(
      note,
      async (request: UpdateNoteRequest): Promise<Note> => {
        sent.push(request);
        await gate;
        if (fail) {
          throw new Error('offline');
        }
        return notes.updateNote(request);
      },
      (): void => undefined,
    );
  }

  it('saves once typing pauses, not on every key', async (): Promise<void> => {
    const editing: NoteDraft = draft();
    editing.edit({ body: 'S' });
    editing.edit({ body: 'St' });
    editing.edit({ body: 'Sta' });
    expect(editing.state()).toBe(SaveState.Pending);
    await vi.advanceTimersByTimeAsync(1000);
    expect(sent.map((request: UpdateNoteRequest): string | undefined => request.body)).toEqual(['Sta']);
    expect(editing.state()).toBe(SaveState.Saved);
    expect(sent[0]?.checkpoint).toBe(false);
  });

  it('saves at once, as a checkpoint, when flushed', async (): Promise<void> => {
    const editing: NoteDraft = draft();
    editing.edit({ title: 'Plan' });
    await editing.flush(true);
    expect(sent).toEqual([{ id: note.id, title: 'Plan', body: 'Start', tags: [], checkpoint: true }]);
  });

  it('keeps the edits after a failed save and tries again', async (): Promise<void> => {
    const editing: NoteDraft = draft();
    fail = true;
    editing.edit({ body: 'Never lost' });
    await vi.advanceTimersByTimeAsync(1000);
    expect(editing.state()).toBe(SaveState.Failed);
    expect(editing.isDirty).toBe(true);
    fail = false;
    await vi.advanceTimersByTimeAsync(5000);
    expect(editing.state()).toBe(SaveState.Saved);
    await expect(notes.getNote({ id: note.id })).resolves.toMatchObject({ body: 'Never lost' });
  });

  it('stays unsaved when typing continues during a save', async (): Promise<void> => {
    const editing: NoteDraft = draft();
    let release: () => void = (): void => undefined;
    gate = new Promise<void>((resolve: () => void): void => {
      release = resolve;
    });
    editing.edit({ body: 'one' });
    const saving: Promise<void> = editing.flush(false);
    await Promise.resolve();
    await Promise.resolve();
    editing.edit({ body: 'one two' });
    release();
    await saving;
    expect(editing.isDirty).toBe(true);
    await editing.flush(false);
    expect(editing.isDirty).toBe(false);
    expect(sent.map((request: UpdateNoteRequest): string | undefined => request.body)).toEqual(['one', 'one two']);
  });

  it('does not take outside changes over unsaved typing', (): void => {
    const editing: NoteDraft = draft();
    editing.edit({ body: 'mine' });
    editing.reset({ ...note, body: 'theirs' });
    expect(editing.body()).toBe('mine');
  });
});
