import type { DownloadItem, Session, WebContents } from 'electron';

import { DownloadSession } from './download-session';
import { ElectronDownloadHandle } from './electron-download-handle';
import type { InterruptedDownload } from './interrupted-download';
import type { WillDownloadListener } from './will-download-listener';

/**
 * {@link DownloadSession} over an Electron `Session`.
 */
export class ElectronDownloadSession extends DownloadSession {
  public constructor(private readonly session: Session) {
    super();
  }

  public onWillDownload(listener: WillDownloadListener): void {
    this.session.on('will-download', (_event: Electron.Event, item: DownloadItem, contents: WebContents): void => {
      listener(new ElectronDownloadHandle(item), this.pageUrlOf(contents));
    });
  }

  public resumeInterrupted(download: InterruptedDownload): void {
    this.session.createInterruptedDownload({
      path: download.path,
      urlChain: [...download.urlChain],
      mimeType: download.mimeType,
      offset: download.offset,
      length: download.length,
      lastModified: download.lastModified,
      eTag: download.eTag,
      startTime: download.startedAt / 1000,
    });
  }

  public download(url: string): void {
    this.session.downloadURL(url);
  }

  // Downloads that Orbit starts itself (retries, resumes) have no live page behind them.
  private pageUrlOf(contents: WebContents | null | undefined): string | undefined {
    if (contents === null || contents === undefined || contents.isDestroyed()) {
      return undefined;
    }
    const url: string = contents.getURL();
    return url === '' ? undefined : url;
  }
}
