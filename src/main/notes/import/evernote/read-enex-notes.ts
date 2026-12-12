import type { FileStats } from '../../files/file-stats';
import type { NoteFiles } from '../../files/note-files';

const opening: Buffer = Buffer.from('<note>');
const closing: Buffer = Buffer.from('</note>');

/**
 * Reads an Evernote export a piece at a time and answers each `<note>…</note>` in turn, so an
 * export of many notes and pictures never has to fit in memory at once. A note longer than
 * `largest` bytes is passed over and answered as `undefined`.
 * @param files The file system.
 * @param path The `.enex` file.
 * @param largest The longest note read, in bytes.
 * @param chunkSize How much is read at a time.
 * @returns Returns each note's XML.
 */
export async function* readEnexNotes(
  files: NoteFiles,
  path: string,
  largest: number,
  chunkSize: number = 8 * 1024 * 1024,
): AsyncGenerator<string | undefined> {
  const stats: FileStats | undefined = await files.stat(path);
  const size: number = stats?.size ?? 0;
  let buffer: Buffer = Buffer.alloc(0);
  let position: number = 0;
  let isSkipping: boolean = false;
  for (;;) {
    if (isSkipping) {
      const end: number = buffer.indexOf(closing);
      if (end >= 0) {
        buffer = buffer.subarray(end + closing.length);
        isSkipping = false;
        yield undefined;
        continue;
      }
      buffer = buffer.subarray(Math.max(0, buffer.length - closing.length));
    } else {
      const start: number = buffer.indexOf(opening);
      const end: number = start < 0 ? -1 : buffer.indexOf(closing, start);
      if (start >= 0 && end >= 0) {
        const xml: string = buffer.subarray(start, end + closing.length).toString('utf8');
        buffer = buffer.subarray(end + closing.length);
        yield xml;
        continue;
      }
      if (start < 0) {
        buffer = buffer.subarray(Math.max(0, buffer.length - opening.length));
      } else if (buffer.length - start > largest) {
        buffer = buffer.subarray(start + opening.length);
        isSkipping = true;
        continue;
      } else {
        buffer = buffer.subarray(start);
      }
    }
    if (position >= size) {
      return;
    }
    const read: Uint8Array = await files.readRange(path, position, chunkSize);
    if (read.byteLength === 0) {
      return;
    }
    position += read.byteLength;
    buffer = Buffer.concat([buffer, read]);
  }
}
