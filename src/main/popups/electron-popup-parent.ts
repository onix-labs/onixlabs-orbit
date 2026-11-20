import { type BrowserWindow, screen } from 'electron';

import type { PopupBlurListener } from './popup-blur-listener';
import { PopupParent } from './popup-parent';
import type { ScreenPoint } from './screen-point';
import type { ScreenRectangle } from './screen-rectangle';

/**
 * {@link PopupParent} over an Orbit `BrowserWindow` and Electron's `screen`.
 */
export class ElectronPopupParent extends PopupParent {
  public constructor(private readonly window: BrowserWindow) {
    super();
  }

  public contentBounds(): ScreenRectangle {
    return this.window.getContentBounds();
  }

  public workAreaFor(rectangle: ScreenRectangle): ScreenRectangle {
    return screen.getDisplayMatching({
      x: Math.round(rectangle.x),
      y: Math.round(rectangle.y),
      width: Math.max(1, Math.round(rectangle.width)),
      height: Math.max(1, Math.round(rectangle.height)),
    }).workArea;
  }

  public pointer(): ScreenPoint {
    return screen.getCursorScreenPoint();
  }

  public focus(): void {
    if (!this.window.isDestroyed()) {
      this.window.focus();
    }
  }

  public onDisplaced(listener: PopupBlurListener): void {
    this.window.on('move', listener);
    this.window.on('resize', listener);
    this.window.on('minimize', listener);
    this.window.on('hide', listener);
    this.window.on('enter-full-screen', listener);
    this.window.on('leave-full-screen', listener);
  }

  public onBlur(listener: PopupBlurListener): void {
    this.window.on('blur', listener);
  }
}
