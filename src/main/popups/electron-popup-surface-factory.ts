import type { PopupMode } from '@shared/popups/popup-mode';
import type { BrowserWindow } from 'electron';

import type { EventPublisher } from '../ipc/event-publisher';
import type { AppWindows } from '../windows/app-windows';
import { ElectronPopupSurface } from './electron-popup-surface';
import type { PopupSurface } from './popup-surface';
import { PopupSurfaceFactory } from './popup-surface-factory';

/**
 * Makes one Orbit window's pop-up windows, through the app's window factory.
 */
export class ElectronPopupSurfaceFactory extends PopupSurfaceFactory {
  public constructor(
    private readonly parent: BrowserWindow,
    private readonly windows: AppWindows,
    private readonly events: EventPublisher,
  ) {
    super();
  }

  public create(mode: PopupMode): PopupSurface {
    return new ElectronPopupSurface(this.windows.openPopup(this.parent, mode), this.events);
  }
}
