import { join } from 'node:path';
import { deflateRawSync } from 'node:zlib';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { NotesTestBed } from '../testing/notes-test-bed';
import { ZipArchive } from './zip-archive';

interface TestEntry {
  readonly name: string;
  readonly data: string;
  readonly deflate: boolean;
}

/** Writes a minimal .zip, so the reader is tested against the format rather than its own output. */
function buildZip(entries: ReadonlyArray<TestEntry>): Uint8Array {
  const locals: Array<Buffer> = [];
  const central: Array<Buffer> = [];
  let offset: number = 0;
  for (const entry of entries) {
    const name: Buffer = Buffer.from(entry.name, 'utf8');
    const raw: Buffer = Buffer.from(entry.data, 'utf8');
    const data: Buffer = entry.deflate ? deflateRawSync(raw) : raw;
    const local: Buffer = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(entry.deflate ? 8 : 0, 8);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(name.length, 26);
    const header: Buffer = Buffer.alloc(46);
    header.writeUInt32LE(0x02014b50, 0);
    header.writeUInt16LE(0x800, 8);
    header.writeUInt16LE(entry.deflate ? 8 : 0, 10);
    header.writeUInt32LE(data.length, 20);
    header.writeUInt32LE(raw.length, 24);
    header.writeUInt16LE(name.length, 28);
    header.writeUInt32LE(offset, 42);
    locals.push(local, name, data);
    central.push(header, name);
    offset += local.length + name.length + data.length;
  }
  const directory: Buffer = Buffer.concat(central);
  const end: Buffer = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, directory, end]);
}

describe('ZipArchive', (): void => {
  let bed: NotesTestBed;

  beforeEach(async (): Promise<void> => {
    bed = await NotesTestBed.create();
  });

  afterEach(async (): Promise<void> => {
    await bed.dispose();
  });

  it('unpacks stored and deflated entries', async (): Promise<void> => {
    const archive: string = join(bed.folder, 'export.zip');
    await bed.files.write(
      archive,
      buildZip([
        { name: 'Notes/a.md', data: '# A', deflate: true },
        { name: 'Notes/b.txt', data: 'plain', deflate: false },
        { name: 'Notes/', data: '', deflate: false },
      ]),
    );
    const out: string = join(bed.folder, 'out');
    await expect(new ZipArchive(bed.files).extract(archive, out)).resolves.toEqual(['Notes/a.md', 'Notes/b.txt']);
    await expect(bed.files.readText(join(out, 'Notes', 'a.md'))).resolves.toBe('# A');
    await expect(bed.files.readText(join(out, 'Notes', 'b.txt'))).resolves.toBe('plain');
  });

  it.each(['../evil.md', '/etc/evil.md', 'a/../../evil.md', 'C:/evil.md'])(
    'refuses an entry outside the folder (%s)',
    async (name: string): Promise<void> => {
      const archive: string = join(bed.folder, 'evil.zip');
      await bed.files.write(archive, buildZip([{ name, data: 'x', deflate: false }]));
      await expect(new ZipArchive(bed.files).extract(archive, join(bed.folder, 'out'))).rejects.toThrow('outside');
      await expect(bed.files.stat(join(bed.folder, 'evil.md'))).resolves.toBeUndefined();
    },
  );

  it('refuses a file that is not an archive', async (): Promise<void> => {
    const archive: string = join(bed.folder, 'fake.zip');
    await bed.files.write(archive, 'this is not a zip file at all, just some text');
    await expect(new ZipArchive(bed.files).entries(archive)).rejects.toThrow('not a .zip');
  });
});
