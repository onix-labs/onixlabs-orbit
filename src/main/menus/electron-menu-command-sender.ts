import { menuCommandContract } from '@shared/ipc/contracts/menu-command-contract';
import type { MenuCommand } from '@shared/menus/menu-command';
import type { MenuCommandTarget } from '@shared/menus/menu-command-target';
import { targetOfMenuCommand } from '@shared/menus/target-of-menu-command';
import { BrowserWindow } from 'electron';

import type { EventPublisher } from '../ipc/event-publisher';
import type { AppLogger } from '../logging/app-logger';
import type { AppWindows } from '../windows/app-windows';

/**
 * Sends an added menu item's command to the Orbit window it is meant for: the focused one (the
 * window under a focused pop-up or sign-in window), else any Orbit window; with none open, opens a
 * window where the command goes.
 */
export class ElectronMenuCommandSender {
  public constructor(
    private readonly windows: AppWindows,
    private readonly events: EventPublisher,
    private readonly logger: AppLogger,
  ) {}

  /**
   * @param command The command.
   * @param mailto For New Message, a `mailto:` link to fill the message from.
   */
  public async send(command: MenuCommand, mailto?: string): Promise<void> {
    const window: BrowserWindow | undefined = this.orbitWindow();
    if (window !== undefined) {
      window.show();
      this.events.publishTo(
        menuCommandContract,
        window.webContents.id,
        mailto === undefined ? { command } : { command, mailto },
      );
      return;
    }
    const target: MenuCommandTarget = targetOfMenuCommand(command, mailto);
    try {
      await this.windows.open(target.path, target.query);
    } catch (error: unknown) {
      this.logger.warn('menu', 'Could not open a window for a menu item.', error);
    }
  }

  private orbitWindow(): BrowserWindow | undefined {
    const focused: BrowserWindow | null = BrowserWindow.getFocusedWindow();
    if (focused !== null) {
      return focused.getParentWindow() ?? focused;
    }
    return BrowserWindow.getAllWindows().find(
      (candidate: BrowserWindow): boolean => candidate.getParentWindow() === null && !candidate.isDestroyed(),
    );
  }
}
