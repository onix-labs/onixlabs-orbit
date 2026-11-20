import { IpcChannel } from '@shared/ipc/ipc-channel';
import type { Note } from '@shared/notes/note';
import { NoteScope } from '@shared/notes/note-scope';
import { NoteSort } from '@shared/notes/note-sort';
import { NoteState } from '@shared/notes/note-state';
import type { NoteSummary } from '@shared/notes/note-summary';
import type { Notebook } from '@shared/notes/notebook';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createNotebookId } from './create-notebook-id';
import { NotesTestBed } from './testing/notes-test-bed';

const minute: number = 60 * 1000;
const day: number = 24 * 60 * minute;

describe('NotesService', (): void => {
  let bed: NotesTestBed;

  beforeEach(async (): Promise<void> => {
    bed = await NotesTestBed.create();
  });

  afterEach(async (): Promise<void> => {
    await bed.dispose();
  });

  async function titles(scope: NoteScope = NoteScope.All, query?: string): Promise<ReadonlyArray<string>> {
    const notes: ReadonlyArray<NoteSummary> = await bed.service.listNotes({ scope, sort: NoteSort.Title, query });
    return notes.map((note: NoteSummary): string => note.title);
  }

  it('creates a note whose title comes from its first heading', async (): Promise<void> => {
    const note: Note = await bed.service.createNote({ body: '# Groceries\n\n- [ ] Milk', tags: ['#Home'] });
    expect(note).toMatchObject({ title: 'Groceries', customTitle: '', tags: ['home'], wordCount: 2 });
    expect(note.preview).toBe('Milk');
    expect(bed.broadcaster.sent).toContainEqual([IpcChannel.NotesChanged, { noteId: note.id }]);
  });

  it('lists pinned notes first and sorts the rest', async (): Promise<void> => {
    await bed.service.createNote({ title: 'Banana' });
    const apple: Note = await bed.service.createNote({ title: 'Apple' });
    await bed.service.createNote({ title: 'Cherry' });
    await bed.service.updateNote({ id: apple.id, isPinned: true });
    await bed.service.updateNote({ id: (await bed.service.findNote('Cherry'))?.id ?? apple.id, isPinned: true });
    expect(await titles()).toEqual(['Apple', 'Cherry', 'Banana']);
    expect(await titles(NoteScope.Pinned)).toEqual(['Apple', 'Cherry']);
  });

  it('searches titles, text and tags with the full-text index', async (): Promise<void> => {
    await bed.service.createNote({ title: 'Trip', body: 'Book the trains to Edinburgh' });
    await bed.service.createNote({ title: 'Work', body: 'Quarterly planning', tags: ['travel'] });
    await bed.service.createNote({ title: 'Other', body: 'Nothing here' });
    expect(await titles(NoteScope.All, 'edinb')).toEqual(['Trip']);
    expect(await titles(NoteScope.All, 'travel')).toEqual(['Work']);
    expect(await titles(NoteScope.All, 'train')).toEqual(['Trip']);
    expect(await titles(NoteScope.All, '"unbalanced AND (')).toEqual([]);
  });

  it('shows the matching words as the preview when searching', async (): Promise<void> => {
    await bed.service.createNote({
      title: 'Long',
      body: `${'filler '.repeat(40)}the needle is here ${'more '.repeat(40)}`,
    });
    const found: ReadonlyArray<NoteSummary> = await bed.service.listNotes({
      scope: NoteScope.All,
      sort: NoteSort.Updated,
      query: 'needle',
    });
    expect(found[0]?.preview).toContain('needle');
  });

  it('archives, trashes and restores a note', async (): Promise<void> => {
    const note: Note = await bed.service.createNote({ title: 'Old' });
    await bed.service.setNoteState(note.id, NoteState.Archived);
    expect(await titles()).toEqual([]);
    expect(await titles(NoteScope.Archived)).toEqual(['Old']);
    const trashed: Note = await bed.service.setNoteState(note.id, NoteState.Trashed);
    expect(trashed.trashedAt).toBe(bed.clock.now().toISOString());
    expect(await titles(NoteScope.Trash)).toEqual(['Old']);
    const restored: Note = await bed.service.setNoteState(note.id, NoteState.Active);
    expect(restored.trashedAt).toBeUndefined();
    expect(await titles()).toEqual(['Old']);
  });

  it('deletes for good only from the trash', async (): Promise<void> => {
    const note: Note = await bed.service.createNote({ title: 'Keep' });
    await expect(bed.service.deleteNote(note.id)).resolves.toBe(false);
    await bed.service.setNoteState(note.id, NoteState.Trashed);
    await expect(bed.service.deleteNote(note.id)).resolves.toBe(true);
    await expect(bed.service.getNote(note.id)).resolves.toBeUndefined();
  });

  it('empties the trash, and lets notes go by themselves after 30 days', async (): Promise<void> => {
    const old: Note = await bed.service.createNote({ title: 'Old' });
    await bed.service.setNoteState(old.id, NoteState.Trashed);
    bed.clock.advance(20 * day);
    const recent: Note = await bed.service.createNote({ title: 'Recent' });
    await bed.service.setNoteState(recent.id, NoteState.Trashed);
    bed.clock.advance(11 * day);
    await expect(bed.service.purgeExpired()).resolves.toBe(1);
    expect(await titles(NoteScope.Trash)).toEqual(['Recent']);
    await expect(bed.service.emptyTrash()).resolves.toBe(1);
    expect(await titles(NoteScope.Trash)).toEqual([]);
  });

  it('finds backlinks by title, whatever the case', async (): Promise<void> => {
    const plan: Note = await bed.service.createNote({ body: '# Project Plan' });
    await bed.service.createNote({ title: 'Monday', body: 'Read [[project plan]] first' });
    await bed.service.createNote({ title: 'Code', body: '`[[Project Plan]]` is how you link' });
    const links: ReadonlyArray<NoteSummary> = await bed.service.listBacklinks(plan.id);
    expect(links.map((note: NoteSummary): string => note.title)).toEqual(['Monday']);
  });

  it('suggests link targets that start with what was typed first', async (): Promise<void> => {
    await bed.service.createNote({ title: 'Reading list' });
    await bed.service.createNote({ title: 'Book reading' });
    await bed.service.createNote({ title: 'Unrelated' });
    const suggestions: ReadonlyArray<string> = (await bed.service.suggestLinks('read')).map(
      (link: { readonly title: string }): string => link.title,
    );
    expect(suggestions).toEqual(['Reading list', 'Book reading']);
  });

  it('keeps a revision of the text before a checkpoint and restores it', async (): Promise<void> => {
    const note: Note = await bed.service.createNote({ body: 'First draft' });
    await bed.service.updateNote({ id: note.id, body: 'Second draft', checkpoint: true });
    const [revision] = await bed.service.listRevisions(note.id);
    expect(revision?.title).toBe('First draft');
    const restored: Note = await bed.service.restoreRevision(note.id, revision?.id ?? 0);
    expect(restored.body).toBe('First draft');
    expect(
      (await bed.service.listRevisions(note.id)).map((each: { readonly title: string }): string => each.title),
    ).toEqual(['Second draft', 'First draft']);
  });

  it('keeps one revision per stretch of typing, not one per autosave', async (): Promise<void> => {
    const note: Note = await bed.service.createNote({ body: 'a' });
    await bed.service.updateNote({ id: note.id, body: 'ab' });
    bed.clock.advance(minute);
    await bed.service.updateNote({ id: note.id, body: 'abc' });
    bed.clock.advance(minute);
    await bed.service.updateNote({ id: note.id, body: 'abcd' });
    expect(await bed.service.listRevisions(note.id)).toHaveLength(1);
    bed.clock.advance(15 * minute);
    await bed.service.updateNote({ id: note.id, body: 'abcde' });
    expect(await bed.service.listRevisions(note.id)).toHaveLength(2);
  });

  it('keeps at most 50 revisions of a note', async (): Promise<void> => {
    const note: Note = await bed.service.createNote({ body: 'v0' });
    for (let version: number = 1; version <= 55; version++) {
      await bed.service.updateNote({ id: note.id, body: `v${String(version)}`, checkpoint: true });
    }
    expect(await bed.service.listRevisions(note.id)).toHaveLength(50);
  });

  it('tells agents about a save only when the user saves or leaves a changed note', async (): Promise<void> => {
    const note: Note = await bed.service.createNote({ title: 'Plan' });
    await bed.service.updateNote({ id: note.id, body: 'typing' });
    await bed.service.updateNote({ id: note.id, body: 'typing more' });
    expect(bed.posted).toHaveLength(0);
    await bed.service.updateNote({ id: note.id, checkpoint: true });
    await bed.service.updateNote({ id: note.id, checkpoint: true });
    expect(bed.posted).toHaveLength(1);
    expect(bed.posted[0]).toMatchObject({ kind: 'notes.note-saved', subjectKey: note.id });
  });

  it('lists the tags on everyday notes', async (): Promise<void> => {
    await bed.service.createNote({ title: 'A', tags: ['work', 'ideas'] });
    await bed.service.createNote({ title: 'B', tags: ['work'] });
    const archived: Note = await bed.service.createNote({ title: 'C', tags: ['old'] });
    await bed.service.setNoteState(archived.id, NoteState.Archived);
    await expect(bed.service.listTags()).resolves.toEqual([
      { name: 'ideas', count: 1 },
      { name: 'work', count: 2 },
    ]);
    expect(
      (await bed.service.listNotes({ scope: NoteScope.All, sort: NoteSort.Title, tag: 'ideas' })).map(
        (each: NoteSummary): string => each.title,
      ),
    ).toEqual(['A']);
  });

  it('lists a notebook with its sections, and trashes their notes when it is deleted', async (): Promise<void> => {
    const work: Notebook = await bed.service.createNotebook({ name: 'Work' });
    const meetings: Notebook = await bed.service.createNotebook({ name: 'Meetings', parentId: work.id });
    await bed.service.createNote({ title: 'Roadmap', notebookId: work.id });
    await bed.service.createNote({ title: 'Standup', notebookId: meetings.id });
    await bed.service.createNote({ title: 'Loose' });
    expect(
      (await bed.service.listNotes({ scope: NoteScope.All, sort: NoteSort.Title, notebookId: work.id })).map(
        (each: NoteSummary): string => each.title,
      ),
    ).toEqual(['Roadmap', 'Standup']);
    expect((await bed.service.listNotebooks()).find((each: Notebook): boolean => each.id === work.id)?.noteCount).toBe(
      1,
    );
    await expect(bed.service.deleteNotebook(work.id)).resolves.toBe(2);
    await expect(bed.service.listNotebooks()).resolves.toEqual([]);
    expect(await titles(NoteScope.Trash)).toEqual(['Roadmap', 'Standup']);
  });

  it('refuses a note in a notebook that does not exist', async (): Promise<void> => {
    await expect(bed.service.createNote({ notebookId: createNotebookId() })).rejects.toThrow('no such notebook');
  });

  it('runs changes one at a time, so concurrent edits never interleave', async (): Promise<void> => {
    const note: Note = await bed.service.createNote({ body: '' });
    await Promise.all([
      bed.service.updateNote({ id: note.id, body: 'one' }),
      bed.service.updateNote({ id: note.id, tags: ['two'] }),
    ]);
    await expect(bed.service.getNote(note.id)).resolves.toMatchObject({ body: 'one', tags: ['two'] });
  });
});
