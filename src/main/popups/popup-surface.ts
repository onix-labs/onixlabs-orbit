import type { PopupContent } from '@shared/popups/popup-content';

import type { PopupBlurListener } from './popup-blur-listener';
import type { ScreenRectangle } from './screen-rectangle';

/**
 * One small borderless window that draws pop-ups over an Orbit window. An abstraction over
 * Electron's `BrowserWindow`, so the pop-up logic is tested without Electron.
 */
export abstract class PopupSurface {
  /** The id of the window's page, which its messages arrive from. */
  public abstract readonly contentsId: number;

  /** Sends the window what to draw, or `undefined` to clear it. */
  public abstract send(content: PopupContent | undefined): void;

  public abstract place(bounds: ScreenRectangle): void;

  /** Shows the window if it is hidden: focused for menus and dialogs, unfocused otherwise. */
  public abstract show(takeFocus: boolean): void;

  public abstract hide(): void;

  public abstract isShown(): boolean;

  public abstract onBlur(listener: PopupBlurListener): void;

  public abstract destroy(): void;
}
