import { type BrowserWindow, type Rectangle, screen } from 'electron';

import type { AppWindows } from '../../windows/app-windows';
import { QuickAddWindow } from './quick-add-window';

const width: number = 560;
const height: number = 210;

/**
 * {@link QuickAddWindow} as a small borderless window, centred near the top of the screen the
 * pointer is on. It is made when wanted and closed after (on Enter, Esc, or a click elsewhere), so
 * nothing that looks for "an Orbit window" ever finds it hidden. It never calls `focus()` on macOS,
 * which would bring Orbit forward: there it is a panel, which takes the keyboard when shown.
 */
export class ElectronQuickAddWindow extends QuickAddWindow {
  private current: BrowserWindow | undefined = undefined;

  public constructor(
    private readonly windows: AppWindows,
    private readonly platform: string,
  ) {
    super();
  }

  public show(): void {
    if (this.current !== undefined && !this.current.isDestroyed()) {
      this.bringForward(this.current);
      return;
    }
    const area: Rectangle = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea;
    const window: BrowserWindow = this.windows.openQuickAdd({
      x: Math.round(area.x + (area.width - width) / 2),
      y: Math.round(area.y + area.height * 0.2),
      width,
      height,
      backgroundColor: this.windows.backgroundColour(),
    });
    this.current = window;
    window.once('ready-to-show', (): void => {
      this.bringForward(window);
    });
    window.on('blur', (): void => {
      window.close();
    });
    window.once('closed', (): void => {
      if (this.current === window) {
        this.current = undefined;
      }
    });
  }

  public close(): void {
    if (this.current !== undefined && !this.current.isDestroyed()) {
      this.current.close();
    }
  }

  private bringForward(window: BrowserWindow): void {
    window.show();
    if (this.platform !== 'darwin') {
      window.focus();
    }
  }
}
