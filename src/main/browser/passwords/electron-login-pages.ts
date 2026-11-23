import type { SignInFill } from '@shared/browser/sign-in-form-messages';
import { pageFillSignInContract } from '@shared/ipc/contracts/page-sign-in-contracts';
import { type WebContents, webContents } from 'electron';

import { LoginPages } from './login-pages';

/**
 * {@link LoginPages} over Electron's web contents.
 */
export class ElectronLoginPages extends LoginPages {
  /** The pages waiting to move on, so each gets one pair of listeners however often it sends. */
  private readonly waiting: Map<number, () => void> = new Map<number, () => void>();

  /** @param isPrivate Whether a page is in a private window. */
  public constructor(private readonly isPrivatePage: (contentsId: number) => boolean) {
    super();
  }

  public currentUrl(contentsId: number): string | undefined {
    const contents: WebContents | undefined = webContents.fromId(contentsId);
    return contents === undefined || contents.isDestroyed() ? undefined : contents.getURL();
  }

  public isPrivate(contentsId: number): boolean {
    return this.isPrivatePage(contentsId);
  }

  public afterNextNavigation(contentsId: number, callback: () => void): void {
    const contents: WebContents | undefined = webContents.fromId(contentsId);
    if (contents === undefined || contents.isDestroyed()) {
      return;
    }
    const isWaiting: boolean = this.waiting.has(contentsId);
    this.waiting.set(contentsId, callback);
    if (isWaiting) {
      return;
    }
    const moved: () => void = (): void => {
      contents.off('did-navigate', moved);
      contents.off('did-navigate-in-page', movedInPage);
      const next: (() => void) | undefined = this.waiting.get(contentsId);
      this.waiting.delete(contentsId);
      next?.();
    };
    // A sign-in that changes the address without loading a page (as single-page sites do).
    const movedInPage: (_event: Electron.Event, _url: string, isMainFrame: boolean) => void = (
      _event: Electron.Event,
      _url: string,
      isMainFrame: boolean,
    ): void => {
      if (isMainFrame) {
        moved();
      }
    };
    contents.on('did-navigate', moved);
    contents.on('did-navigate-in-page', movedInPage);
    contents.once('destroyed', (): void => {
      this.waiting.delete(contentsId);
    });
  }

  public fill(contentsId: number, fill: SignInFill): void {
    const contents: WebContents | undefined = webContents.fromId(contentsId);
    if (contents === undefined || contents.isDestroyed()) {
      return;
    }
    // The top document only: a frame never receives a sign-in.
    contents.mainFrame.send(pageFillSignInContract.channel, pageFillSignInContract.payload.parse(fill));
  }
}
