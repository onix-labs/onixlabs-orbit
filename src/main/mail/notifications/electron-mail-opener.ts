import { menuCommandContract } from '@shared/ipc/contracts/menu-command-contract';
import { mailOpenRequestedContract } from '@shared/ipc/contracts/mail-open-requested-contract';
import type { MessageRef } from '@shared/mail/message-ref';
import { MenuCommand } from '@shared/menus/menu-command';
import { BrowserWindow } from 'electron';

import type { EventPublisher } from '../../ipc/event-publisher';
import type { AppLogger } from '../../logging/app-logger';
import type { AppWindows } from '../../windows/app-windows';
import { MailOpener } from './mail-opener';

/**
 * {@link MailOpener} for Orbit's windows: brings the focused (or any) Orbit window forward and asks
 * it to open the message; with no window open, opens one on Mail with the message.
 */
export class ElectronMailOpener extends MailOpener {
  public constructor(
    private readonly windows: AppWindows,
    private readonly events: EventPublisher,
    private readonly logger: AppLogger,
  ) {
    super();
  }

  public async open(ref: MessageRef | undefined): Promise<void> {
    const window: BrowserWindow | undefined = this.orbitWindow();
    if (window !== undefined) {
      window.show();
      window.focus();
      if (ref === undefined) {
        this.events.publishTo(menuCommandContract, window.webContents.id, { command: MenuCommand.GoMail });
      } else {
        this.events.publishTo(mailOpenRequestedContract, window.webContents.id, ref);
      }
      return;
    }
    try {
      await this.windows.open(
        'mail',
        ref === undefined ? {} : { openAccount: ref.accountId, openMessage: ref.messageId },
      );
    } catch (error: unknown) {
      this.logger.warn('mail', 'Could not open a window for a new-mail notification.', error);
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
