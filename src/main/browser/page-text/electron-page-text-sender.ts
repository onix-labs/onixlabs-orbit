import type { ReadTextRequest } from '@shared/browser/read-text-request';
import { pageReadTextContract } from '@shared/ipc/contracts/page-read-text-contract';
import { type WebContents, webContents } from 'electron';

import { PageTextSender } from './page-text-sender';

/**
 * {@link PageTextSender} over Electron: the request goes to the page's main frame, where only
 * Orbit's page preload listens.
 */
export class ElectronPageTextSender extends PageTextSender {
  public send(contentsId: number, request: ReadTextRequest): boolean {
    const contents: WebContents | undefined = webContents.fromId(contentsId);
    if (contents === undefined || contents.isDestroyed()) {
      return false;
    }
    contents.send(pageReadTextContract.channel, pageReadTextContract.payload.parse(request));
    return true;
  }
}
