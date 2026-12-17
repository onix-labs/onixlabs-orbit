import { DOCUMENT } from '@angular/common';
import { Inject, Injectable } from '@angular/core';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';

import type { ClosingListener } from './closing-listener';

/**
 * Whether this window is a private browser window, which the main process opens with `private=1`
 * in its address. Read once, as the window starts (`app.config.ts` asks for it before the first
 * navigation), because moving to another part drops the query from the address.
 */
@Injectable({ providedIn: 'root' })
export class PrivateWindow {
  public readonly isPrivate: boolean;

  public constructor(@Inject(DOCUMENT) private readonly document: Document) {
    this.isPrivate = new URLSearchParams(document.location.search).get('private') === '1';
  }

  /**
   * Calls back as the window's page goes away (the window closing), for what must not outlive it.
   * @param listener What to do.
   * @returns Returns a function that stops listening.
   */
  public onClosing(listener: ClosingListener): Unsubscribe {
    const window: Window | null = this.document.defaultView;
    if (window === null) {
      return (): void => undefined;
    }
    const handler: ClosingListener = (): void => {
      listener();
    };
    window.addEventListener('pagehide', handler);
    return (): void => {
      window.removeEventListener('pagehide', handler);
    };
  }
}
