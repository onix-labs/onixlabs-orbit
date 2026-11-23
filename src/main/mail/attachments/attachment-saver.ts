import type { AttachmentFiller } from './attachment-filler';
import type { AttachmentWriter } from '../providers/attachment-writer';

/**
 * Writes attachments to the user's Downloads folder.
 */
export abstract class AttachmentSaver {
  /**
   * @param fileName The attachment's name, as the sender gave it (untrusted).
   * @param bytes Its content.
   * @returns Returns the name of the file written, which may differ to avoid overwriting.
   */
  public abstract save(fileName: string, bytes: Uint8Array): Promise<string>;

  /**
   * Writes a file a piece at a time, so a large one is never held whole; a file that fails or is
   * cancelled part way is removed. By default the pieces are gathered and saved together.
   * @param fileName The name, as the sender gave it (untrusted).
   * @param fill Writes the content through the writer it is given.
   * @returns Returns the name of the file written.
   */
  public async saveStreamed(fileName: string, fill: AttachmentFiller): Promise<string> {
    const pieces: Array<Uint8Array> = [];
    const write: AttachmentWriter = async (piece: Uint8Array): Promise<void> => {
      pieces.push(piece);
      await Promise.resolve();
    };
    await fill(write);
    return this.save(fileName, Buffer.concat(pieces));
  }

  /**
   * Writes a file where the user chose (Save As), a piece at a time.
   * @param path The full path the user chose in the system's save dialog.
   * @param fill Writes the content.
   */
  public async saveStreamedTo(_path: string, _fill: AttachmentFiller): Promise<void> {
    await Promise.reject(new Error('This saver writes only to Downloads.'));
  }

  /**
   * Where a file written by `save` or `saveStreamed` is, to open it.
   * @param fileName The name it was written under.
   * @returns Returns its full path.
   */
  public abstract pathOf(fileName: string): string;
}
