import { popupContentChangedContract } from '@shared/ipc/contracts/popup-content-changed-contract';
import type { PopupContent } from '@shared/popups/popup-content';
import type { BrowserWindow } from 'electron';

import type { EventPublisher } from '../ipc/event-publisher';
import type { PopupBlurListener } from './popup-blur-listener';
import { PopupSurface } from './popup-surface';
import type { ScreenRectangle } from './screen-rectangle';

/**
 * {@link PopupSurface} over a borderless, transparent child window made by the window factory.
 */
export class ElectronPopupSurface extends PopupSurface {
  public readonly contentsId: number;

  public constructor(
    private readonly window: BrowserWindow,
    private readonly events: EventPublisher,
  ) {
    super();
    this.contentsId = window.webContents.id;
  }

  public send(content: PopupContent | undefined): void {
    if (!this.window.isDestroyed()) {
      this.events.publishTo(popupContentChangedContract, this.contentsId, content);
    }
  }

  public place(bounds: ScreenRectangle): void {
    if (!this.window.isDestroyed()) {
      this.window.setBounds(bounds);
    }
  }

  public show(takeFocus: boolean): void {
    if (this.window.isDestroyed() || this.window.isVisible()) {
      return;
    }
    if (takeFocus) {
      this.window.show();
      this.window.focus();
    } else {
      this.window.showInactive();
    }
  }

  public hide(): void {
    if (!this.window.isDestroyed()) {
      this.window.hide();
    }
  }

  public isShown(): boolean {
    return !this.window.isDestroyed() && this.window.isVisible();
  }

  public onBlur(listener: PopupBlurListener): void {
    this.window.on('blur', listener);
  }

  public destroy(): void {
    if (!this.window.isDestroyed()) {
      this.window.destroy();
    }
  }
}
