import { join } from 'node:path';

import type { ImportResult } from '@shared/notes/import-result';
import { ImportSource } from '@shared/notes/import-source';
import type { Note } from '@shared/notes/note';
import { NoteScope } from '@shared/notes/note-scope';
import { NoteSort } from '@shared/notes/note-sort';
import type { NoteSummary } from '@shared/notes/note-summary';
import type { Notebook } from '@shared/notes/notebook';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { NotesTestBed } from '../testing/notes-test-bed';
import { NoteImporter } from './note-importer';

const png: Uint8Array = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);

describe('NoteImporter', (): void => {
  let bed: NotesTestBed;
  let importer: NoteImporter;
  let source: string;

  beforeEach(async (): Promise<void> => {
    bed = await NotesTestBed.create();
    importer = new NoteImporter(bed.files, bed.notes, bed.notebooks, bed.attachments, bed.clock);
    source = join(bed.folder, 'My Notes');
  });

  afterEach(async (): Promise<void> => {
    await bed.dispose();
  });

  async function all(): Promise<ReadonlyArray<Note>> {
    const summaries: ReadonlyArray<NoteSummary> = await bed.notes.list({ scope: NoteScope.All, sort: NoteSort.Title });
    const notes: Array<Note> = [];
    for (const summary of summaries) {
      const note: Note | undefined = await bed.notes.get(summary.id);
      if (note !== undefined) {
        notes.push(note);
      }
    }
    return notes;
  }

  it('imports a folder of files as notebooks, with front matter and images', async (): Promise<void> => {
    await bed.files.write(
      join(source, 'Work', 'plan.md'),
      '---\ntitle: Roadmap\ntags: [work, "Q4"]\ncreated: 2024-02-01T10:00:00Z\nupdated: 2024-03-01T10:00:00Z\n---\nSee ![chart](images/chart%201.png) and [the list](../todo.txt).\n',
    );
    await bed.files.write(join(source, 'Work', 'images', 'chart 1.png'), png);
    await bed.files.write(join(source, 'todo.txt'), 'Milk\nEggs\n');
    await bed.files.write(join(source, 'page.html'), '<h1>Saved page</h1><p>Hello <b>there</b></p>');
    await bed.files.write(join(source, 'notes.pdf'), 'not a note');
    await bed.files.write(join(source, '.hidden.md'), 'skip me');

    const result: ImportResult = await importer.importFolder(source, ImportSource.Folder);

    expect(result).toEqual({ notebooks: 2, notes: 3, attachments: 1, skipped: ['notes.pdf: not a note'] });
    const notebooks: ReadonlyArray<Notebook> = await bed.notebooks.list();
    expect(notebooks.map((notebook: Notebook): string => notebook.name)).toEqual(['My Notes', 'Work']);
    const notes: ReadonlyArray<Note> = await all();
    expect(notes.map((note: Note): string => note.title)).toEqual(['Roadmap', 'Saved page', 'todo']);
    const roadmap: Note | undefined = notes[0];
    expect(roadmap).toMatchObject({
      tags: ['work', 'q4'],
      createdAt: '2024-02-01T10:00:00.000Z',
      updatedAt: '2024-03-01T10:00:00.000Z',
    });
    expect(roadmap?.body).toMatch(/!\[chart\]\(attachment:[0-9a-f]{64}\.png\) and \[\[todo\|the list\]\]/);
    expect(notes[1]?.body).toBe('# Saved page\n\nHello **there**\n');
  });

  it('never reads outside the chosen folder', async (): Promise<void> => {
    await bed.files.write(join(bed.folder, 'secret.png'), png);
    await bed.files.write(join(source, 'note.md'), '![x](../secret.png) ![y](/etc/hosts.png) ![z](%2e%2e/secret.png)');
    const result: ImportResult = await importer.importFolder(source, ImportSource.Folder);
    expect(result.attachments).toBe(0);
    expect((await all())[0]?.body).toBe('![x](../secret.png) ![y](/etc/hosts.png) ![z](%2e%2e/secret.png)');
  });

  it('imports a Notion export: names without ids, database tags and dates, links between pages', async (): Promise<void> => {
    const id: string = '0123456789abcdef0123456789abcdef';
    const other: string = 'fedcba9876543210fedcba9876543210';
    await bed.files.write(
      join(source, `Projects ${id}.md`),
      `# Projects\n\nSee [Launch](Projects%20${id}/Launch%20${other}.md)\n\n![](Projects%20${id}/diagram.png)\n`,
    );
    await bed.files.write(join(source, `Projects ${id}`, 'diagram.png'), png);
    await bed.files.write(
      join(source, `Projects ${id}`, `Launch ${other}.md`),
      '# Launch\n\nStatus: Doing\nCreated: November 3, 2025 9:15 AM\n\nShip it.\n',
    );
    await bed.files.write(
      join(source, `Tasks ${id}.csv`),
      'Name,Tags,Created,Last edited time\n"Write ""docs""","writing, docs","January 2, 2025 10:00 AM","January 5, 2025 10:00 AM"\n',
    );
    await bed.files.write(join(source, `Tasks ${id}`, `Write docs ${other}.md`), '# Write "docs"\n\nDraft.\n');

    const result: ImportResult = await importer.importFolder(source, ImportSource.Notion);

    expect(result.skipped).toEqual([]);
    expect(result.attachments).toBe(1);
    const notebooks: ReadonlyArray<string> = (await bed.notebooks.list()).map(
      (notebook: Notebook): string => notebook.name,
    );
    expect(notebooks).toEqual(['My Notes', 'Projects', 'Tasks']);
    const notes: ReadonlyArray<Note> = await all();
    const projects: Note | undefined = notes.find((note: Note): boolean => note.title === 'Projects');
    expect(projects?.body).toContain('See [[Launch]]');
    expect(projects?.body).toMatch(/!\[\]\(attachment:[0-9a-f]{64}\.png\)/);
    expect(notes.find((note: Note): boolean => note.title === 'Launch')?.createdAt).toBe(
      new Date('November 3, 2025 9:15 AM').toISOString(),
    );
    expect(notes.find((note: Note): boolean => note.title === 'Write "docs"')).toMatchObject({
      tags: ['writing', 'docs'],
      createdAt: new Date('January 2, 2025 10:00 AM').toISOString(),
      updatedAt: new Date('January 5, 2025 10:00 AM').toISOString(),
    });
  });

  it('turns Obsidian image embeds into attachments', async (): Promise<void> => {
    await bed.files.write(join(source, 'Daily.md'), 'Today ![[photo.png]]');
    await bed.files.write(join(source, 'attachments', 'photo.png'), png);
    await importer.importFolder(source, ImportSource.Folder);
    expect((await all())[0]?.body).toMatch(/^Today !\[photo\.png\]\(attachment:[0-9a-f]{64}\.png\)$/);
  });

  it('keeps an Obsidian vault’s links, tags and pictures', async (): Promise<void> => {
    await bed.files.write(join(source, '.obsidian', 'app.json'), '{}');
    await bed.files.write(
      join(source, 'Index.md'),
      [
        '[[2024-plan]], [[Work/2024-plan#Budget]], [[2024-plan#^a1|the block]], [[The Plan]], [[Todo]]',
        '![[2024-plan]] and [[Nowhere]] and [[#Later]] and ![[photo.png|300]]',
        '| [[2024-plan\\|cell]] | [[2024-plan]] |',
        '`[[2024-plan]] #not-code` #Idea #area/home #2024 a#b',
        '```',
        '[[2024-plan]] #nor-this',
        '```',
      ].join('\n'),
    );
    await bed.files.write(
      join(source, 'Work', '2024-plan.md'),
      '---\naliases:\n  - The Plan\ntags: work\n---\n# Plan for the year\n\nSee [[Todo]].\n',
    );
    await bed.files.write(join(source, 'Work', 'Todo.md'), '# Work list\n');
    await bed.files.write(join(source, 'Todo.md'), '# Home list\n');
    await bed.files.write(join(source, 'files', 'photo.png'), png);

    const result: ImportResult = await importer.importFolder(source, ImportSource.Folder);

    expect(result).toMatchObject({ notes: 4, attachments: 1, skipped: [] });
    const notes: ReadonlyArray<Note> = await all();
    const index: Note | undefined = notes.find((note: Note): boolean => note.title === 'Index');
    expect(index?.tags).toEqual(['idea', 'area/home']);
    expect(index?.body.replace(/attachment:[0-9a-f]{64}/, 'attachment:x').split('\n')).toEqual([
      '[[Plan for the year|2024-plan]], [[Plan for the year|Work/2024-plan > Budget]], [[Plan for the year|the block]], [[Plan for the year|The Plan]], [[Home list|Todo]]',
      '[[Plan for the year|2024-plan]] and [[Nowhere]] and [[Index|Later]] and ![photo.png](attachment:x.png)',
      '| [[Plan for the year\\|cell]] | [[Plan for the year\\|2024-plan]] |',
      '`[[2024-plan]] #not-code` #Idea #area/home #2024 a#b',
      '```',
      '[[2024-plan]] #nor-this',
      '```',
    ]);
    const plan: Note | undefined = notes.find((note: Note): boolean => note.title === 'Plan for the year');
    expect(plan).toMatchObject({ tags: ['work'], body: '# Plan for the year\n\nSee [[Work list|Todo]].\n' });
  });

  it('leaves # words alone in a folder that is no Obsidian vault', async (): Promise<void> => {
    await bed.files.write(join(source, 'Issues.md'), 'Fixed #bug today');
    await importer.importFolder(source, ImportSource.Folder);
    expect((await all())[0]?.tags).toEqual([]);
  });
});
