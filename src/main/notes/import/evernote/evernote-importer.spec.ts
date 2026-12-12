import { createHash } from 'node:crypto';
import { join } from 'node:path';

import type { ImportResult } from '@shared/notes/import-result';
import type { Note } from '@shared/notes/note';
import type { Notebook } from '@shared/notes/notebook';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { NotesTestBed } from '../../testing/notes-test-bed';
import { EvernoteImporter } from './evernote-importer';
import { readEnexNotes } from './read-enex-notes';

const pixel: string =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const pdf: string = Buffer.from('%PDF-1.4 a small document').toString('base64');

function md5Of(base64: string): string {
  return createHash('md5').update(Buffer.from(base64, 'base64')).digest('hex');
}

function enexOf(notes: ReadonlyArray<string>): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE en-export SYSTEM "http://xml.evernote.com/pub/evernote-export4.dtd">
<en-export export-date="20261201T090000Z" application="Evernote" version="10.0">
${notes.join('\n')}
</en-export>
`;
}

const trip: string = `<note>
  <title>Trip to Lisbon &amp; Porto</title>
  <created>20250301T081500Z</created>
  <updated>20250302T120000Z</updated>
  <tag>travel</tag>
  <tag>2025</tag>
  <note-attributes><source-url>https://example.com/lisbon guide</source-url></note-attributes>
  <content><![CDATA[<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<!DOCTYPE en-note SYSTEM "http://xml.evernote.com/pub/enml2.dtd">
<en-note><h2>Packing</h2><div><en-todo checked="true"/>Passport</div><div><en-todo/>Charger</div>
<div><b>Hotel:</b> near the river</div><en-media type="image/png" hash="${md5Of(pixel)}"/>
<en-media type="application/pdf" hash="${md5Of(pdf)}"/></en-note>]]></content>
  <resource>
    <data encoding="base64">
${pixel}
    </data>
    <mime>image/png</mime>
    <resource-attributes><file-name>map.png</file-name></resource-attributes>
  </resource>
  <resource>
    <data encoding="base64">${pdf}</data>
    <mime>application/pdf</mime>
    <resource-attributes><file-name>tickets.pdf</file-name></resource-attributes>
  </resource>
</note>`;

describe('EvernoteImporter', (): void => {
  let bed: NotesTestBed;
  let importer: EvernoteImporter;

  beforeEach(async (): Promise<void> => {
    bed = await NotesTestBed.create();
    importer = new EvernoteImporter(bed.files, bed.notes, bed.notebooks, bed.attachments, bed.clock);
  });

  afterEach(async (): Promise<void> => {
    await bed.dispose();
  });

  it('imports an export as a notebook, with titles, tags, dates, tasks and pictures', async (): Promise<void> => {
    const file: string = join(bed.folder, 'Travel.enex');
    await bed.files.write(
      file,
      enexOf([trip, '<note><title>Empty</title><content><![CDATA[<en-note></en-note>]]></content></note>']),
    );

    const result: ImportResult = await importer.importFiles([file]);

    expect(result).toMatchObject({ notebooks: 1, notes: 2, attachments: 2 });
    expect(result.skipped).toEqual([]);
    const notebooks: ReadonlyArray<Notebook> = await bed.service.listNotebooks();
    expect(notebooks.map((each: Notebook): string => each.name)).toEqual(['Travel']);
    const note: Note | undefined = await bed.service.findNote('Trip to Lisbon & Porto');
    expect(note).toMatchObject({
      tags: ['travel', '2025'],
      createdAt: '2025-03-01T08:15:00.000Z',
      updatedAt: '2025-03-02T12:00:00.000Z',
      notebookId: notebooks[0]?.id,
    });
    expect(note?.body).toContain('## Packing\n\n- [x] Passport\n- [ ] Charger');
    expect(note?.body).toContain('**Hotel:** near the river');
    expect(note?.body).toMatch(/!\[map\]\(attachment:[0-9a-f]{64}\.png\)/);
    expect(note?.body).toMatch(/\[tickets\.pdf\]\(attachment:[0-9a-f]{64}\.pdf\)/);
    expect(note?.body).toContain('[Source](https://example.com/lisbon%20guide)');
  });

  it('passes over a note that is not well formed, and a file with no notes', async (): Promise<void> => {
    const broken: string = join(bed.folder, 'Broken.enex');
    await bed.files.write(broken, enexOf(['<note><title>Half</title><content>', trip]));
    const empty: string = join(bed.folder, 'Empty.enex');
    await bed.files.write(empty, enexOf([]));

    const result: ImportResult = await importer.importFiles([broken, empty]);

    expect(result.notes).toBe(0);
    expect(result.skipped).toEqual(['Broken.enex, note 1: could not be read', 'Empty.enex: no notes in it']);
  });

  it('never expands entities the file declares itself', async (): Promise<void> => {
    const file: string = join(bed.folder, 'Entities.enex');
    await bed.files.write(
      file,
      `<?xml version="1.0"?><!DOCTYPE en-export [<!ENTITY boom "BOOM">]><en-export>
<note><title>&boom;</title><content><![CDATA[<en-note>&boom;</en-note>]]></content></note></en-export>`,
    );

    await importer.importFiles([file]);

    await expect(bed.service.findNote('&boom;')).resolves.toBeDefined();
  });
});

describe('readEnexNotes', (): void => {
  let bed: NotesTestBed;

  beforeEach(async (): Promise<void> => {
    bed = await NotesTestBed.create();
  });

  afterEach(async (): Promise<void> => {
    await bed.dispose();
  });

  it('finds each note across the pieces it reads, and passes over one too large', async (): Promise<void> => {
    const file: string = join(bed.folder, 'Many.enex');
    const big: string = `<note><title>Big</title><content>${'x'.repeat(400)}</content></note>`;
    await bed.files.write(
      file,
      enexOf(['<note><title>One</title></note>', big, '<note><title>Two</title><note-attributes/></note>']),
    );
    const found: Array<string | undefined> = [];

    for await (const xml of readEnexNotes(bed.files, file, 200, 7)) {
      found.push(xml);
    }

    expect(found).toEqual([
      '<note><title>One</title></note>',
      undefined,
      '<note><title>Two</title><note-attributes/></note>',
    ]);
  });
});
