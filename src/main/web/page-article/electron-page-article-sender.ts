import { pageReadArticleContract } from '@shared/ipc/contracts/page-article-contracts';
import { type WebContents, webContents } from 'electron';

import { PageArticleSender } from './page-article-reader';

/**
 * {@link PageArticleSender} over Electron: asks the page's top document only.
 */
export class ElectronPageArticleSender extends PageArticleSender {
  public send(contentsId: number, token: string, withPictures: boolean): boolean {
    const contents: WebContents | undefined = webContents.fromId(contentsId);
    if (contents === undefined || contents.isDestroyed()) {
      return false;
    }
    contents.mainFrame.send(
      pageReadArticleContract.channel,
      pageReadArticleContract.payload.parse({ token, withPictures }),
    );
    return true;
  }
}
