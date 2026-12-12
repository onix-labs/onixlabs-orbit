import { IpcChannel } from '@shared/ipc/ipc-channel';
import { isNoteId } from '@shared/notes/is-note-id';
import type { LinksRenamed } from '@shared/notes/links-renamed';
import { linksRenamedSchema } from '@shared/notes/links-renamed-schema';
import type { Note } from '@shared/notes/note';
import type { NoteId } from '@shared/notes/note-id';
import type { NoteLink } from '@shared/notes/note-link';
import { NoteScope } from '@shared/notes/note-scope';
import { NoteSort } from '@shared/notes/note-sort';
import { NoteState } from '@shared/notes/note-state';
import type { NoteSummary } from '@shared/notes/note-summary';
import type { Notebook } from '@shared/notes/notebook';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { SqliteStatement } from '../storage/sqlite-statement';
import { NotesTestBed } from './testing/notes-test-bed';

function noteIdFor(index: number, kind: string): NoteId {
  const id: string = `note-${kind}${index.toString(16).padStart(7, '0')}-0000-4000-8000-000000000000`;
  if (!isNoteId(id)) {
    throw new Error('Not a note id.');
  }
  return id;
}

describe('Links between notes', (): void => {
  let bed: NotesTestBed;

  beforeEach(async (): Promise<void> => {
    bed = await NotesTestBed.create();
  });

  afterEach(async (): Promise<void> => {
    await bed.dispose();
  });

  function renames(): ReadonlyArray<LinksRenamed> {
    return bed.broadcaster.sent
      .filter(([channel]: [IpcChannel, unknown]): boolean => channel === IpcChannel.NotesLinksRenamed)
      .map(([, payload]: [IpcChannel, unknown]): LinksRenamed => linksRenamedSchema.parse(payload));
  }

  it('renames 1,000 links in one step when the note is saved under a new title', async (): Promise<void> => {
    const target: Note = await bed.service.createNote({ title: 'Project plan', body: 'Ship it.' });
    const statements: Array<SqliteStatement> = [];
    for (let index: number = 0; index < 1000; index++) {
      const now: string = bed.clock.now().toISOString();
      statements.push(
        ...bed.notes.saveStatements({
          id: noteIdFor(index, 'a'),
          notebookId: undefined,
          customTitle: `Meeting ${String(index)}`,
          body: `We talked about [[Project plan]] and [[project  plan|the plan]].`,
          tags: [],
          isPinned: false,
          state: NoteState.Active,
          createdAt: now,
          updatedAt: now,
          trashedAt: undefined,
        }),
      );
    }
    await bed.notes.run(statements);

    const started: number = Date.now();
    await bed.service.updateNote({ id: target.id, title: 'Roadmap', checkpoint: true });
    const took: number = Date.now() - started;

    const [renamed] = renames();
    expect(renamed).toMatchObject({ noteId: target.id, from: 'Project plan', to: 'Roadmap', notes: 1000 });
    const sample: Note | undefined = await bed.notes.get(noteIdFor(500, 'a'));
    expect(sample?.body).toBe('We talked about [[Roadmap]] and [[Roadmap|the plan]].');
    expect(await bed.service.listBacklinks(target.id)).toHaveLength(1000);
    expect(took).toBeLessThan(15_000);

    // Undo puts every note back, and the title too, as one step.
    expect(await bed.service.undoLinksRenamed(renamed?.renameId ?? '')).toBe(1000);
    expect((await bed.notes.get(noteIdFor(500, 'a')))?.body).toContain('[[Project plan]]');
    expect((await bed.service.getNote(target.id))?.title).toBe('Project plan');
    expect(await bed.service.listBacklinks(target.id)).toHaveLength(1000);
    // Setting up 1,000 notes is slow on a loaded machine; the rename itself is held to its own limit above.
  }, 60_000);

  it('keeps links attached while a new title is still being typed', async (): Promise<void> => {
    const target: Note = await bed.service.createNote({ title: 'Garden' });
    const source: Note = await bed.service.createNote({ title: 'Weekend', body: 'Work on the [[Garden]].' });
    await bed.service.updateNote({ id: target.id, title: 'Gard' });
    await bed.service.updateNote({ id: target.id, title: 'Allotment' });

    expect((await bed.service.listBacklinks(target.id)).map((note: NoteSummary): string => note.id)).toEqual([
      source.id,
    ]);
    expect((await bed.service.findNote('Garden', source.id))?.id).toBe(target.id);
    expect((await bed.service.getNote(source.id))?.body).toBe('Work on the [[Garden]].');
    expect(renames()).toEqual([]);
  });

  it('tells two notes with one title apart, and links to the one chosen', async (): Promise<void> => {
    const home: Notebook = await bed.service.createNotebook({ name: 'Home' });
    const work: Notebook = await bed.service.createNotebook({ name: 'Work' });
    const homePlan: Note = await bed.service.createNote({ title: 'Plan', notebookId: home.id });
    const workPlan: Note = await bed.service.createNote({ title: 'Plan', notebookId: work.id });

    const suggestions: ReadonlyArray<NoteLink> = await bed.service.suggestLinks('pla');
    expect(suggestions.map((link: NoteLink): string | undefined => link.detail).sort()).toEqual(['Home', 'Work']);

    const source: Note = await bed.service.createNote({ title: 'Monday' });
    await bed.service.updateNote({
      id: source.id,
      body: 'See [[Plan]].',
      linkTargets: [{ title: 'Plan', noteId: homePlan.id }],
    });
    expect((await bed.service.findNote('Plan', source.id))?.id).toBe(homePlan.id);
    expect(await bed.service.listBacklinks(homePlan.id)).toHaveLength(1);
    expect(await bed.service.listBacklinks(workPlan.id)).toHaveLength(0);
  });

  it('attaches a link written before its note existed, and lets go of a deleted one', async (): Promise<void> => {
    const source: Note = await bed.service.createNote({ title: 'Ideas', body: 'One day: [[Boat]].' });
    const boat: Note = await bed.service.createNote({ title: 'Boat' });
    expect((await bed.service.findNote('Boat', source.id))?.id).toBe(boat.id);

    await bed.service.setNoteState(boat.id, NoteState.Trashed);
    await bed.service.deleteNote(boat.id);
    const second: Note = await bed.service.createNote({ title: 'Boat' });
    expect((await bed.service.findNote('Boat', source.id))?.id).toBe(second.id);
  });

  it('lists 5,000 notes a page at a time, each once', async (): Promise<void> => {
    const statements: Array<SqliteStatement> = [];
    const now: string = bed.clock.now().toISOString();
    for (let index: number = 0; index < 5000; index++) {
      statements.push(
        ...bed.notes.saveStatements({
          id: noteIdFor(index, 'b'),
          notebookId: undefined,
          customTitle: `Note ${String(index % 50)}`,
          body: '',
          tags: [],
          isPinned: false,
          state: NoteState.Active,
          createdAt: now,
          updatedAt: now,
          trashedAt: undefined,
        }),
      );
    }
    await bed.notes.run(statements);
    const seen: Set<string> = new Set<string>();
    for (let offset: number = 0; ; offset += 200) {
      const page: ReadonlyArray<NoteSummary> = await bed.service.listNotes({
        scope: NoteScope.All,
        sort: NoteSort.Title,
        limit: 200,
        offset,
      });
      for (const note of page) {
        seen.add(note.id);
      }
      if (page.length < 200) {
        break;
      }
    }
    expect(seen.size).toBe(5000);
    // Saving 5,000 notes takes over a second alone and several times that when every suite runs at once.
  }, 60_000);
});
