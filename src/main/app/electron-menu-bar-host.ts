import { app, Menu, nativeImage, Tray } from 'electron';

import type { AppLogger } from '../logging/app-logger';
import type { MenuBarActions, MenuBarHost, MenuBarIcon } from './menu-bar-presence';
import { menuBarTemplateIcon, trayIcon } from './menu-bar-icons';

/**
 * {@link MenuBarHost} on Electron: a `Tray`, the Mac's Dock, and the system's login items.
 */
export class ElectronMenuBarHost implements MenuBarHost {
  public readonly isMac: boolean = process.platform === 'darwin';

  public constructor(private readonly logger: AppLogger) {}

  public createIcon(actions: MenuBarActions): MenuBarIcon {
    const tray: Tray = new Tray(this.image());
    tray.setToolTip('Orbit');
    tray.setContextMenu(
      Menu.buildFromTemplate([
        {
          label: 'Open Orbit',
          click: (): void => {
            actions.openWindow();
          },
        },
        { type: 'separator' },
        {
          label: 'Quit Orbit',
          click: (): void => {
            actions.quit();
          },
        },
      ]),
    );
    // Windows and Linux open a window on a plain click; a Mac shows the menu instead.
    if (!this.isMac) {
      tray.on('click', (): void => {
        actions.openWindow();
      });
    }
    return tray;
  }

  public showInDock(isShown: boolean): void {
    const dock: Electron.Dock | undefined = app.dock;
    if (dock === undefined || dock.isVisible() === isShown) {
      return;
    }
    if (isShown) {
      dock.show().catch((error: unknown): void => {
        this.logger.warn('app', 'Orbit could not come back to the Dock.', error);
      });
    } else {
      dock.hide();
    }
  }

  public setOpensAtLogin(opensAtLogin: boolean): void {
    // Linux has no login items Electron can set, and an unpackaged run must never add one.
    if (process.platform === 'linux' || !app.isPackaged) {
      return;
    }
    if (app.getLoginItemSettings().openAtLogin !== opensAtLogin) {
      app.setLoginItemSettings({ openAtLogin: opensAtLogin });
    }
  }

  private image(): Electron.NativeImage {
    const source: { readonly x1: string; readonly x2: string } = this.isMac ? menuBarTemplateIcon : trayIcon;
    const image: Electron.NativeImage = nativeImage.createFromDataURL(source.x1);
    image.addRepresentation({ scaleFactor: 2, dataURL: source.x2 });
    image.setTemplateImage(this.isMac);
    return image;
  }
}
