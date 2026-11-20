import type { InterruptedDownload } from './interrupted-download';
import type { WillDownloadListener } from './will-download-listener';

/**
 * The download side of a web session. An abstraction over Electron's `Session`, so the download
 * manager can be tested without Electron.
 */
export abstract class DownloadSession {
  /** Listens for every download the session starts, including those it carries on or retries. */
  public abstract onWillDownload(listener: WillDownloadListener): void;

  /** Carries on a download from its partial file; it arrives through `onWillDownload`, interrupted. */
  public abstract resumeInterrupted(download: InterruptedDownload): void;

  /** Starts downloading an address again; it arrives through `onWillDownload`. */
  public abstract download(url: string): void;
}
