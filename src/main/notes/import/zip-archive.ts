import { join } from 'node:path';
import { promisify, TextDecoder } from 'node:util';
import { inflateRaw } from 'node:zlib';

import type { FileStats } from '../files/file-stats';
import { isInsideFolder } from '../files/is-inside-folder';
import type { NoteFiles } from '../files/note-files';
import { NotesError } from '../notes-error';
import type { ZipEntry } from './zip-entry';

const inflate: (buffer: Uint8Array) => Promise<Buffer> = promisify(inflateRaw);
const endOfDirectory: number = 0x06054b50;
const directoryEntry: number = 0x02014b50;
const localHeader: number = 0x04034b50;
/** Archives this big are refused rather than read: about 8 GB unpacked, or 200,000 files. */
const maximumTotal: number = 8 * 1024 * 1024 * 1024;
const maximumEntries: number = 200_000;
const maximumEntry: number = 1024 * 1024 * 1024;

/**
 * Unpacks a .zip archive (such as Notion's export) into a folder, without a library: stored and
 * deflated entries, the two kinds Notion and every common tool write. Every entry's name is checked
 * to land inside the folder ("zip slip"), sizes are capped against zip bombs, and inflating runs
 * on Node's thread pool so the main process keeps going.
 */
export class ZipArchive {
  public constructor(private readonly files: NoteFiles) {}

  /**
   * @param archive The .zip file.
   * @param folder The folder to unpack into; created if missing.
   * @returns Returns the paths written, relative to the folder.
   */
  public async extract(archive: string, folder: string): Promise<ReadonlyArray<string>> {
    const entries: ReadonlyArray<ZipEntry> = await this.entries(archive);
    const written: Array<string> = [];
    let total: number = 0;
    await this.files.makeFolder(folder);
    for (const entry of entries) {
      const name: string = entry.name.replace(/\\/g, '/');
      if (name.endsWith('/') || (entry.flags & 1) === 1 || name.startsWith('__MACOSX/')) {
        continue;
      }
      if (/^[a-zA-Z]:/.test(name) || name.startsWith('/') || !isInsideFolder(folder, name)) {
        throw new NotesError(`The archive has an entry outside its folder: ${name}`);
      }
      total += entry.size;
      if (entry.size > maximumEntry || total > maximumTotal) {
        throw new NotesError('The archive is too large to import.');
      }
      await this.files.write(join(folder, ...name.split('/')), await this.read(archive, entry));
      written.push(name);
    }
    return written;
  }

  public async entries(archive: string): Promise<ReadonlyArray<ZipEntry>> {
    const stats: FileStats | undefined = await this.files.stat(archive);
    if (stats === undefined || stats.size < 22) {
      throw new NotesError('That is not a .zip archive.');
    }
    const tailLength: number = Math.min(stats.size, 65_557);
    const tail: DataView = this.view(await this.files.readRange(archive, stats.size - tailLength, tailLength));
    let end: number = -1;
    for (let at: number = tail.byteLength - 22; at >= 0; at--) {
      if (tail.getUint32(at, true) === endOfDirectory) {
        end = at;
        break;
      }
    }
    if (end < 0) {
      throw new NotesError('That is not a .zip archive.');
    }
    const count: number = tail.getUint16(end + 10, true);
    const directorySize: number = tail.getUint32(end + 12, true);
    const directoryOffset: number = tail.getUint32(end + 16, true);
    if (count === 0xffff || directoryOffset === 0xffffffff || directorySize === 0xffffffff) {
      throw new NotesError('This archive is too large to read here; unzip it and import the folder instead.');
    }
    if (count > maximumEntries) {
      throw new NotesError('The archive has too many files to import.');
    }
    const directory: Uint8Array = await this.files.readRange(archive, directoryOffset, directorySize);
    const view: DataView = this.view(directory);
    const decoder: TextDecoder = new TextDecoder('utf-8');
    const entries: Array<ZipEntry> = [];
    let at: number = 0;
    for (let index: number = 0; index < count; index++) {
      if (at + 46 > view.byteLength || view.getUint32(at, true) !== directoryEntry) {
        throw new NotesError('The archive is damaged.');
      }
      const nameLength: number = view.getUint16(at + 28, true);
      const extraLength: number = view.getUint16(at + 30, true);
      const commentLength: number = view.getUint16(at + 32, true);
      entries.push({
        flags: view.getUint16(at + 8, true),
        method: view.getUint16(at + 10, true),
        compressedSize: view.getUint32(at + 20, true),
        size: view.getUint32(at + 24, true),
        localHeaderOffset: view.getUint32(at + 42, true),
        name: decoder.decode(directory.subarray(at + 46, at + 46 + nameLength)),
      });
      at += 46 + nameLength + extraLength + commentLength;
    }
    return entries;
  }

  private async read(archive: string, entry: ZipEntry): Promise<Uint8Array> {
    const header: DataView = this.view(await this.files.readRange(archive, entry.localHeaderOffset, 30));
    if (header.byteLength < 30 || header.getUint32(0, true) !== localHeader) {
      throw new NotesError('The archive is damaged.');
    }
    const start: number = entry.localHeaderOffset + 30 + header.getUint16(26, true) + header.getUint16(28, true);
    const data: Uint8Array = await this.files.readRange(archive, start, entry.compressedSize);
    let bytes: Uint8Array;
    if (entry.method === 0) {
      bytes = data;
    } else if (entry.method === 8) {
      bytes = await inflate(data);
    } else {
      throw new NotesError(`The archive uses a kind of compression Orbit cannot read (${String(entry.method)}).`);
    }
    if (bytes.byteLength !== entry.size) {
      throw new NotesError('The archive is damaged.');
    }
    return bytes;
  }

  private view(bytes: Uint8Array): DataView {
    return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }
}
