import type { FileEntry } from './file-entry';
import type { FileStats } from './file-stats';

/**
 * The file system, as notes use it: attachments, import and export. Every call is asynchronous,
 * so the main process never waits on the disk.
 */
export abstract class NoteFiles {
  public abstract read(path: string): Promise<Uint8Array>;

  public abstract readText(path: string): Promise<string>;

  /** Reads `length` bytes from `position`, or fewer at the end of the file. */
  public abstract readRange(path: string, position: number, length: number): Promise<Uint8Array>;

  /** Writes a file, creating its folder first. */
  public abstract write(path: string, data: Uint8Array | string): Promise<void>;

  public abstract makeFolder(path: string): Promise<void>;

  /** Makes a new, empty folder inside `parent` and answers its path. */
  public abstract makeTemporaryFolder(parent: string, prefix: string): Promise<string>;

  public abstract list(path: string): Promise<ReadonlyArray<FileEntry>>;

  /** Answers `undefined` when there is nothing at the path. */
  public abstract stat(path: string): Promise<FileStats | undefined>;

  /** Removes a file or a folder and everything in it; nothing there is not an error. */
  public abstract remove(path: string): Promise<void>;
}
