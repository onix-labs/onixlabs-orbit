import { Script } from 'node:vm';

import type { ImportResult } from '@shared/notes/import-result';
import type { Note } from '@shared/notes/note';
import type { Notebook } from '@shared/notes/notebook';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { FakeNotesScriptRunner } from '../../testing/fake-notes-script-runner';
import { NotesTestBed } from '../../testing/notes-test-bed';
import type { AppleNoteListing } from './apple-note-listing';
import { AppleNotesImporter } from './apple-notes-importer';
import { appleNotesScripts } from './apple-notes-scripts';

const pixel: string =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

function listing(
  id: string,
  name: string,
  folder: ReadonlyArray<string>,
  extra?: Partial<AppleNoteListing>,
): AppleNoteListing {
  return {
    id,
    name,
    account: 'iCloud',
    folder,
    isLocked: false,
    createdAt: '2025-01-02T03:04:05.000Z',
    updatedAt: '2025-02-03T04:05:06.000Z',
    ...extra,
  };
}

describe('AppleNotesImporter', (): void => {
  let bed: NotesTestBed;
  let runner: FakeNotesScriptRunner;
  let importer: AppleNotesImporter;

  beforeEach(async (): Promise<void> => {
    bed = await NotesTestBed.create();
    runner = new FakeNotesScriptRunner();
    importer = new AppleNotesImporter('darwin', runner, bed.notes, bed.notebooks, bed.attachments, bed.clock);
  });

  afterEach(async (): Promise<void> => {
    await bed.dispose();
  });

  async function names(): Promise<ReadonlyArray<string>> {
    return (await bed.service.listNotebooks()).map((each: Notebook): string => each.name);
  }

  it('imports each note with its text, dates, folder and pictures', async (): Promise<void> => {
    runner.listing = [
      listing('x-coredata://1', 'Shopping', ['Notes']),
      listing('x-coredata://2', 'Trip', ['Travel', 'Portugal']),
    ];
    runner.bodies.set(
      'x-coredata://1',
      '<div><h1>Shopping</h1></div><ul><li>Milk</li><li>Bread</li></ul><div><b>Shop</b> on <a href="https://example.com">the corner</a></div>',
    );
    runner.bodies.set('x-coredata://2', `<div>Trip</div><div>Lisbon first.</div><div><img src="${pixel}"></div>`);

    const result: ImportResult = await importer.importAll();

    expect(result).toEqual({ notebooks: 4, notes: 2, attachments: 1, skipped: [] });
    expect([...(await names())].sort()).toEqual(['Apple Notes', 'Notes', 'Portugal', 'Travel']);
    const shopping: Note | undefined = await bed.service.findNote('Shopping');
    expect(shopping).toMatchObject({
      customTitle: 'Shopping',
      body: '- Milk\n- Bread\n\n**Shop** on [the corner](https://example.com)\n',
      createdAt: '2025-01-02T03:04:05.000Z',
      updatedAt: '2025-02-03T04:05:06.000Z',
    });
    const trip: Note | undefined = await bed.service.findNote('Trip');
    expect(trip?.body).toMatch(/^Lisbon first\.\n\n!\[\]\(attachment:[0-9a-f]{64}\.png\)\n$/);
  });

  it('leaves out locked notes, saying so, and Recently Deleted', async (): Promise<void> => {
    runner.listing = [
      listing('1', 'Passwords', ['Notes'], { isLocked: true }),
      listing('2', 'Gone', ['Recently Deleted']),
      listing('3', 'Kept', ['Notes']),
    ];
    runner.bodies.set('3', '<div>Kept</div><div>Text</div>');

    const result: ImportResult = await importer.importAll();

    expect(result).toMatchObject({ notes: 1, skipped: ['Passwords: locked'] });
    expect(JSON.stringify(runner.inputs)).not.toContain('"1"');
    await expect(bed.service.findNote('Gone')).resolves.toBeUndefined();
  });

  it('puts each account in its own section when there are several', async (): Promise<void> => {
    runner.listing = [listing('1', 'A', ['Notes']), listing('2', 'B', ['Notes'], { account: 'On My Mac' })];
    runner.bodies.set('1', '<div>A</div>');
    runner.bodies.set('2', '<div>B</div>');

    await importer.importAll();

    expect([...(await names())].sort()).toEqual(['Apple Notes', 'Notes', 'Notes', 'On My Mac', 'iCloud']);
  });

  it('asks for the text a batch at a time, passing ids only as data', async (): Promise<void> => {
    runner.listing = Array.from({ length: 30 }, (_value: unknown, index: number): AppleNoteListing =>
      listing(`id-${String(index)}`, `Note ${String(index)}`, ['Notes']),
    );
    for (const note of runner.listing) {
      runner.bodies.set(note.id, `<div>${note.name}</div><div>Body</div>`);
    }

    const result: ImportResult = await importer.importAll();

    expect(result.notes).toBe(30);
    expect(runner.inputs).toHaveLength(3);
    expect(runner.inputs[0]).toEqual({});
    expect(appleNotesScripts.bodies).not.toContain('id-0');
  });

  it('runs scripts that are valid JavaScript, never run here', (): void => {
    for (const script of Object.values(appleNotesScripts)) {
      expect((): Script => new Script(script)).not.toThrow();
    }
  });

  it('refuses an answer that is not what the script promises', async (): Promise<void> => {
    runner.answer = '[{"id": 5}]';
    await expect(importer.importAll()).rejects.toThrow('Apple Notes answered with something unexpected.');
  });

  it('is only offered on a Mac', async (): Promise<void> => {
    const elsewhere: AppleNotesImporter = new AppleNotesImporter(
      'linux',
      runner,
      bed.notes,
      bed.notebooks,
      bed.attachments,
      bed.clock,
    );
    expect(elsewhere.isAvailable).toBe(false);
    await expect(elsewhere.importAll()).rejects.toThrow('Apple Notes can only be imported on a Mac.');
    expect(runner.inputs).toEqual([]);
  });
});
