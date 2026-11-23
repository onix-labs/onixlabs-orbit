import { FileOpener } from '../mail/attachments/file-opener';

/**
 * {@link FileOpener} that keeps what it was asked to open.
 */
export class RecordingFileOpener extends FileOpener {
  public readonly opened: Array<string> = [];

  public async open(path: string): Promise<void> {
    this.opened.push(path);
    return Promise.resolve();
  }
}
