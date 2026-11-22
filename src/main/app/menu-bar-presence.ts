import type { OrbitSettings } from '@shared/models/orbit-settings';

/**
 * The menu bar icon (the system tray on Windows and Linux), as {@link MenuBarPresence} needs it.
 */
export interface MenuBarIcon {
  destroy(): void;
}

/**
 * What {@link MenuBarPresence} asks of the system. Electron's version is in `electron-menu-bar-host.ts`;
 * tests pass a fake.
 */
export interface MenuBarHost {
  /** Whether this is a Mac, where an app normally keeps running in the Dock with no window. */
  readonly isMac: boolean;
  /** Puts Orbit's icon in the menu bar, with a menu to open a window or quit. */
  createIcon(actions: MenuBarActions): MenuBarIcon;
  /** Shows or hides Orbit's icon in the Mac's Dock; does nothing elsewhere. */
  showInDock(isShown: boolean): void;
  /** Starts Orbit when the user logs in, or stops doing so. */
  setOpensAtLogin(opensAtLogin: boolean): void;
}

/**
 * What the menu bar icon's menu does.
 */
export interface MenuBarActions {
  openWindow(): void;
  quit(): void;
}

/**
 * Keeps Orbit running in the menu bar once its last window closes, so reminders and new mail still
 * notify, as the "Keep running in the menu bar" setting says. While it is on, the icon is always
 * there; on a Mac, Orbit also leaves the Dock while it has no window, as menu bar apps do. While it
 * is off, Orbit behaves as before: it stays in a Mac's Dock, and quits elsewhere.
 */
export class MenuBarPresence {
  private icon: MenuBarIcon | undefined = undefined;
  private keepsRunning: boolean = false;

  public constructor(
    private readonly host: MenuBarHost,
    private readonly actions: MenuBarActions,
  ) {}

  /** Follows the settings: adds or removes the icon, and starts at login or not. */
  public apply(settings: OrbitSettings): void {
    this.keepsRunning = settings.keepsRunningInMenuBar;
    if (this.keepsRunning && this.icon === undefined) {
      this.icon = this.host.createIcon(this.actions);
    } else if (!this.keepsRunning && this.icon !== undefined) {
      this.icon.destroy();
      this.icon = undefined;
      // Without the icon a windowless Orbit could only be reached from the Dock, so it goes back.
      this.host.showInDock(true);
    }
    this.host.setOpensAtLogin(settings.opensAtLogin);
  }

  /**
   * Called once the last window has closed.
   * @returns Returns whether Orbit should quit.
   */
  public lastWindowClosed(): boolean {
    if (this.keepsRunning) {
      this.host.showInDock(false);
      return false;
    }
    return !this.host.isMac;
  }

  /** Called when a window opens, so a Mac shows Orbit in the Dock again. */
  public windowOpened(): void {
    this.host.showInDock(true);
  }

  /** Removes the icon, as Orbit quits. */
  public dispose(): void {
    this.icon?.destroy();
    this.icon = undefined;
  }
}
