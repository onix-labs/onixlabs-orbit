import type { AppMenuChangedListener } from './app-menu-changed-listener';
import type { AppMenuExtension } from './app-menu-extension';
import type { AppMenuSection } from './app-menu-section';

/**
 * The application menu's extension point. The browser owns the menu and builds it from its own
 * items and these; the shell and parts add theirs at start, and the browser rebuilds the menu each
 * time. A shortcut already taken (by the browser, which reserves its own, or by another addition)
 * is refused, so nothing silently takes over another part's shortcut.
 */
export class AppMenuExtensions {
  private readonly extensions: Array<AppMenuExtension> = [];
  private readonly reserved: Set<string> = new Set<string>();
  private readonly listeners: Array<AppMenuChangedListener> = [];

  public add(extension: AppMenuExtension): void {
    const accelerator: string | undefined = extension.accelerator;
    if (accelerator !== undefined && this.isTaken(accelerator)) {
      throw new Error(`${accelerator} is already used in the application menu.`);
    }
    this.extensions.push(extension);
    for (const listener of this.listeners) {
      listener();
    }
  }

  /**
   * Keeps the menu owner's own shortcuts from being added again.
   * @param accelerators The shortcuts.
   */
  public reserve(accelerators: ReadonlyArray<string>): void {
    for (const accelerator of accelerators) {
      if (this.extensions.some((extension: AppMenuExtension): boolean => extension.accelerator === accelerator)) {
        throw new Error(`${accelerator} is already used in the application menu.`);
      }
      this.reserved.add(accelerator);
    }
  }

  public list(section: AppMenuSection): ReadonlyArray<AppMenuExtension> {
    return this.extensions.filter((extension: AppMenuExtension): boolean => extension.section === section);
  }

  /** Hears each addition, so the menu can be rebuilt. */
  public onChanged(listener: AppMenuChangedListener): void {
    this.listeners.push(listener);
  }

  private isTaken(accelerator: string): boolean {
    return (
      this.reserved.has(accelerator) ||
      this.extensions.some((extension: AppMenuExtension): boolean => extension.accelerator === accelerator)
    );
  }
}
