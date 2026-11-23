import { menuCommandContract } from '@shared/ipc/contracts/menu-command-contract';
import { MenuCommand } from '@shared/menus/menu-command';
import { BrowserWindow } from 'electron';

import type { EventPublisher } from '../../ipc/event-publisher';
import type { AppLogger } from '../../logging/app-logger';
import type { AppWindows } from '../../windows/app-windows';
import { MailLinkComposer } from './mail-link-composer';

/**
 * {@link MailLinkComposer} for Orbit's windows: the focused (or any) Orbit window comes forward
 * with a new message filled from the link; with none open, a window opens on Mail with it.
 */
export class ElectronMailLinkComposer extends MailLinkComposer {
  public constructor(
    private readonly windows: AppWindows,
    private readonly events: EventPublisher,
    private readonly logger: AppLogger,
  ) {
    super();
  }

  public async compose(mailto: string): Promise<void> {
    const focused: BrowserWindow | null = BrowserWindow.getFocusedWindow();
    const window: BrowserWindow | undefined =
      focused?.getParentWindow() ??
      focused ??
      BrowserWindow.getAllWindows().find(
        (candidate: BrowserWindow): boolean => candidate.getParentWindow() === null && !candidate.isDestroyed(),
      );
    if (window !== undefined) {
      window.show();
      window.focus();
      this.events.publishTo(menuCommandContract, window.webContents.id, { command: MenuCommand.NewMessage, mailto });
      return;
    }
    try {
      await this.windows.open('mail', { compose: 'new', mailto });
    } catch (error: unknown) {
      this.logger.warn('mail', 'Could not open a window for an email link.', error);
    }
  }
}
