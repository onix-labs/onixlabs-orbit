import type { DownloadDoneListener } from './download-done-listener';
import type { DownloadUpdateListener } from './download-update-listener';

/**
 * One running download. An abstraction over Electron's `DownloadItem`, so the download manager can
 * be tested without Electron.
 */
export abstract class DownloadHandle {
  /** The address the file comes from, after redirects. */
  public abstract url(): string;

  /** Every address the download went through, the first being the one asked for. */
  public abstract urlChain(): ReadonlyArray<string>;

  /** The file name the server suggested, already made safe by Chromium. */
  public abstract fileName(): string;

  public abstract mimeType(): string;

  /** The size of the file, or 0 when the server didn't say. */
  public abstract totalBytes(): number;

  public abstract receivedBytes(): number;

  /** Where the file is being written; empty until a path was set or the user picked one. */
  public abstract savePath(): string;

  /** Saves the file here without asking. Only works while the download is being set up. */
  public abstract setSavePath(path: string): void;

  /** Asks the user where to save the file with the system's save dialog, starting at `path`. */
  public abstract askForSavePath(path: string): void;

  /** The server's `ETag`, which lets a later run check the file hasn't changed before resuming. */
  public abstract eTag(): string;

  /** The server's `Last-Modified`, for the same reason. */
  public abstract lastModified(): string;

  public abstract canResume(): boolean;

  public abstract isPaused(): boolean;

  public abstract pause(): void;

  public abstract resume(): void;

  /** Stops the download and deletes the partial file. */
  public abstract cancel(): void;

  public abstract onUpdated(listener: DownloadUpdateListener): void;

  public abstract onDone(listener: DownloadDoneListener): void;
}
