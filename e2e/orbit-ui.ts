import { expect, type Locator, type Page } from '@playwright/test';
import type { MenuItem, WebContents } from 'electron';

import type { OrbitApp } from './orbit-app';

/**
 * Things the end-to-end tests do to Orbit the way a person would: the application menu, the
 * address bar, Orbit's pop-up windows and the web pages in its tabs.
 */
export class OrbitUi {
  public constructor(private readonly orbit: OrbitApp) {}

  /** The tabs in the title strip. */
  public get tabs(): Locator {
    return this.orbit.window.locator('[data-testid^="tab-tab-"]');
  }

  /**
   * Chooses an item of the application menu, as clicking it in the macOS menu bar (or pressing its
   * shortcut) does: Playwright's key presses reach the page, never the menu.
   * @param labels The menu and the item, such as `'File', 'New'`.
   */
  public async chooseMenuItem(...labels: ReadonlyArray<string>): Promise<void> {
    const found: boolean = await this.orbit.application.evaluate(({ Menu }, path: ReadonlyArray<string>): boolean => {
      let items: ReadonlyArray<MenuItem> = Menu.getApplicationMenu()?.items ?? [];
      let item: MenuItem | undefined = undefined;
      for (const label of path) {
        item = items.find((candidate: MenuItem): boolean => candidate.label === label);
        items = item?.submenu?.items ?? [];
      }
      if (item === undefined) {
        return false;
      }
      item.click();
      return true;
    }, labels);
    expect(found, `The menu has ${labels.join(' › ')}`).toBe(true);
  }

  /** Types into the address bar and presses Return. */
  public async go(input: string): Promise<void> {
    const address: Locator = this.orbit.window.getByTestId('address');
    await address.click();
    await address.fill(input);
    await address.press('Enter');
  }

  /**
   * The interactive pop-up window (menus and dialogs) once it shows something. Pop-ups are real
   * windows over Orbit's window, on Orbit's `/popup` route.
   */
  public async interactivePopup(): Promise<Page> {
    return this.windowWhere((page: Page): boolean => page.url().includes('/popup?mode=interactive'));
  }

  /** The web page (a tab, a docked app, a sign-in window) whose address contains `part`. */
  public async webPage(part: string): Promise<Page> {
    return this.windowWhere((page: Page): boolean => !page.url().startsWith('app://') && page.url().includes(part));
  }

  /** The addresses of every web page Orbit has open, read from Electron itself. */
  public async webAddresses(): Promise<ReadonlyArray<string>> {
    return this.orbit.application.evaluate(({ webContents }): ReadonlyArray<string> =>
      webContents
        .getAllWebContents()
        .map((contents: WebContents): string => contents.getURL())
        .filter((url: string): boolean => !url.startsWith('app://') && url !== ''),
    );
  }

  /** Orbit's own windows (not pop-ups, not web pages). */
  public orbitWindows(): ReadonlyArray<Page> {
    return this.orbit.application
      .windows()
      .filter((page: Page): boolean => page.url().startsWith('app://orbit/') && !page.url().includes('/popup'));
  }

  private async windowWhere(isWanted: (page: Page) => boolean): Promise<Page> {
    await expect.poll((): boolean => this.orbit.application.windows().some(isWanted)).toBe(true);
    const found: Page | undefined = this.orbit.application.windows().find(isWanted);
    if (found === undefined) {
      throw new Error('No such window.');
    }
    return found;
  }
}
