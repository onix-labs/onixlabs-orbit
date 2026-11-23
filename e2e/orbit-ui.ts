import { expect, type Locator, type Page } from '@playwright/test';
import type {
  BrowserWindow,
  MenuItem,
  OpenDialogReturnValue,
  Rectangle,
  SaveDialogReturnValue,
  WebContents,
} from 'electron';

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

  /** The passive pop-up window (notices and address suggestions) once it shows something. */
  public async passivePopup(): Promise<Page> {
    return this.windowWhere((page: Page): boolean => page.url().includes('/popup?mode=passive'));
  }

  /** The status pop-up window (the hovered link's address) once Orbit has made it. */
  public async statusPopup(): Promise<Page> {
    return this.windowWhere((page: Page): boolean => page.url().includes('/popup?mode=status'));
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

  /**
   * The addresses of the web pages drawn over `element` in Orbit's main window. Web pages are
   * views the main process lays over the window, so anything of the window's own under one is
   * hidden from the person using it, whatever the window's DOM says.
   */
  public async webPagesOver(element: Locator): Promise<ReadonlyArray<string>> {
    const box: Rectangle | null = await element.boundingBox();
    expect(box, 'the element is on screen').not.toBeNull();
    return this.orbit.application.evaluate(
      ({ BrowserWindow: windows, WebContentsView }, area: Rectangle): Array<string> => {
        const main: BrowserWindow | undefined = windows
          .getAllWindows()
          .find(
            (window: BrowserWindow): boolean =>
              window.getParentWindow() === null &&
              window.webContents.getURL().startsWith('app://orbit/') &&
              !window.webContents.getURL().includes('/popup'),
          );
        const covering: Array<string> = [];
        for (const view of main?.contentView.children ?? []) {
          const bounds: Rectangle = view.getBounds();
          const overlaps: boolean =
            bounds.x < area.x + area.width &&
            area.x < bounds.x + bounds.width &&
            bounds.y < area.y + area.height &&
            area.y < bounds.y + bounds.height;
          if (view instanceof WebContentsView && view.getVisible() && overlaps) {
            covering.push(view.webContents.getURL());
          }
        }
        return covering;
      },
      box ?? { x: 0, y: 0, width: 0, height: 0 },
    );
  }

  /**
   * Answers the next file dialogs Orbit opens with `path`, as a person picking it would: the
   * operating system's dialogs can't be driven by Playwright.
   * @param path The file (or folder) chosen in every open and save dialog from now on.
   */
  public async chooseInFileDialogs(path: string): Promise<void> {
    await this.orbit.application.evaluate(({ dialog }, chosen: string): void => {
      Object.assign(dialog, {
        showSaveDialog: async (): Promise<SaveDialogReturnValue> =>
          Promise.resolve({ canceled: false, filePath: chosen }),
        showOpenDialog: async (): Promise<OpenDialogReturnValue> =>
          Promise.resolve({ canceled: false, filePaths: [chosen] }),
      });
    }, path);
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
