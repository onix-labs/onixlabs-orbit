import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import type { Note } from '@shared/notes/note';
import type { Notebook } from '@shared/notes/notebook';
import { NoteState } from '@shared/notes/note-state';
import type { NotesMirrorStatus } from '@shared/notes/notes-mirror-status';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { NotesTestBed } from '../testing/notes-test-bed';
import { MirrorStore } from './mirror-store';
import { NotesMirror } from './notes-mirror';

const pixel: string =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

describe('NotesMirror', (): void => {
  let bed: NotesTestBed;
  let mirror: NotesMirror;
  let chosen: string;
  let copy: string;

  beforeEach(async (): Promise<void> => {
    bed = await NotesTestBed.create();
    mirror = new NotesMirror(new MirrorStore(bed.database), bed.notes, bed.notebooks, bed.attachments, bed.clock, 5);
    chosen = join(bed.folder, 'iCloud Drive');
    await mkdir(chosen);
    copy = join(await realpath(chosen), 'Orbit Notes');
  });

  afterEach(async (): Promise<void> => {
    await bed.dispose();
  });

  async function read(...path: ReadonlyArray<string>): Promise<string> {
    return readFile(join(copy, ...path), 'utf8');
  }

  it('writes every note as Markdown, in folders for its notebooks, with its pictures', async (): Promise<void> => {
    const work: Notebook = await bed.service.createNotebook({ name: 'Work' });
    const picture: string = (await bed.service.addAttachment({ fileName: 'dot.png', dataUrl: pixel })).id;
    await bed.service.createNote({
      title: 'Plan',
      body: `Ship it.\n\n![dot](attachment:${picture})`,
      notebookId: work.id,
    });
    await bed.service.createNote({ title: 'Groceries', body: 'Milk' });

    const status: NotesMirrorStatus = await mirror.start(chosen);

    expect(status).toMatchObject({ folder: copy, notes: 2, lastError: undefined });
    expect(await read('Groceries.md')).toContain('Milk');
    expect(await read('Work', 'Plan.md')).toContain(`![dot](../attachments/${picture})`);
    expect(existsSync(join(copy, 'attachments', picture))).toBe(true);
  });

  it('follows a change within moments, and renames, moves and deletions too', async (): Promise<void> => {
    await mirror.start(chosen);
    bed.broadcaster.sent.length = 0;
    const note: Note = await bed.service.createNote({ title: 'Draft', body: 'One' });
    mirror.changed();
    await vi.waitFor(async (): Promise<void> => {
      expect(await read('Draft.md')).toContain('One');
    });

    await bed.service.updateNote({ id: note.id, title: 'Final', body: 'Two' });
    await mirror.sync();
    expect(await read('Final.md')).toContain('Two');
    expect(existsSync(join(copy, 'Draft.md'))).toBe(false);

    const archive: Notebook = await bed.service.createNotebook({ name: 'Archive' });
    await bed.service.updateNote({ id: note.id, notebookId: archive.id });
    await mirror.sync();
    expect(await read('Archive', 'Final.md')).toContain('Two');
    expect(existsSync(join(copy, 'Final.md'))).toBe(false);

    await bed.service.setNoteState(note.id, NoteState.Trashed);
    await mirror.sync();
    expect(existsSync(join(copy, 'Archive'))).toBe(false);
  });

  it('keeps titles with / and .. inside the folder', async (): Promise<void> => {
    await bed.service.createNote({ title: '../../outside', body: 'a' });
    await bed.service.createNote({ title: 'a/b\\c', body: 'b' });
    await bed.service.createNote({ title: '..', body: 'c' });

    await mirror.start(chosen);

    expect((await readdir(copy)).sort()).toEqual(['-..-outside.md', 'Untitled.md', 'a-b-c.md']);
    expect(await readdir(chosen)).toEqual(['Orbit Notes']);
  });

  it('never touches files of the user’s own in the folder', async (): Promise<void> => {
    await bed.service.createNote({ title: 'Mine too', body: 'x' });
    await mirror.start(chosen);
    await writeFile(join(copy, 'My own.txt'), 'mine');

    await bed.service.emptyTrash();
    const [note] = await bed.notes.forExport(undefined);
    if (note !== undefined) {
      await bed.service.setNoteState(note.id, NoteState.Trashed);
    }
    await mirror.sync();

    expect(await readdir(copy)).toEqual(['My own.txt']);
  });

  it('writes nothing when the folder was swapped for a link to somewhere else', async (): Promise<void> => {
    await mirror.start(chosen);
    const elsewhere: string = join(bed.folder, 'elsewhere');
    await mkdir(elsewhere);
    await rm(copy, { recursive: true });
    await symlink(elsewhere, copy);
    await bed.service.createNote({ title: 'Secret', body: 'x' });

    await mirror.sync();

    expect(await readdir(elsewhere)).toEqual([]);
    expect((await mirror.status()).lastError).toMatch(/replaced by a link/);
  });

  it('never writes through a link planted where a note’s file goes', async (): Promise<void> => {
    await mirror.start(chosen);
    const target: string = join(bed.folder, 'authorized_keys');
    await writeFile(target, 'untouched');
    await symlink(target, join(copy, 'Keys.md'));
    await bed.service.createNote({ title: 'Keys', body: 'ssh-rsa attacker' });
    await bed.service.createNote({ title: 'Other', body: 'fine' });

    await mirror.sync();

    expect(await readFile(target, 'utf8')).toBe('untouched');
    expect(await read('Other.md')).toContain('fine');
    expect((await mirror.status()).lastError).toMatch(/not a plain file/);
  });

  it('never writes into a notebook folder that is a link', async (): Promise<void> => {
    const work: Notebook = await bed.service.createNotebook({ name: 'Work' });
    await mirror.start(chosen);
    const elsewhere: string = join(bed.folder, 'elsewhere');
    await mkdir(elsewhere);
    await symlink(elsewhere, join(copy, 'Work'));
    await bed.service.createNote({ title: 'Plan', body: 'x', notebookId: work.id });

    await mirror.sync();

    expect(await readdir(elsewhere)).toEqual([]);
    expect((await mirror.status()).lastError).toMatch(/not a folder/);
  });

  it('refuses an “Orbit Notes” in the chosen folder that is a link', async (): Promise<void> => {
    const elsewhere: string = join(bed.folder, 'elsewhere');
    await mkdir(elsewhere);
    await symlink(elsewhere, copy);

    await expect(mirror.start(chosen)).rejects.toThrow(/link/);
  });

  it('stops, leaving the files where they are', async (): Promise<void> => {
    await bed.service.createNote({ title: 'Kept', body: 'x' });
    await mirror.start(chosen);

    expect((await mirror.stop()).folder).toBeUndefined();
    await bed.service.createNote({ title: 'Not copied', body: 'y' });
    await mirror.sync();

    expect(await readdir(copy)).toEqual(['Kept.md']);
  });
});
