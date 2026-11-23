import { getMailNotificationSettingsContract } from '@shared/ipc/contracts/get-mail-notification-settings-contract';
import { saveMailNotificationSettingsContract } from '@shared/ipc/contracts/save-mail-notification-settings-contract';
import type { MailNotificationSettings } from '@shared/mail/mail-notification-settings';

import type { IpcRegistry } from '../../ipc/ipc-registry';
import type { MailNotificationSettingsStore } from './mail-notification-settings-store';

/**
 * Settings › Accounts's notification switches: reads and keeps them, and tells the badge when the
 * Dock count is turned on or off.
 */
export class MailNotificationHandlers {
  public constructor(
    private readonly store: MailNotificationSettingsStore,
    private readonly onSaved: () => Promise<void>,
  ) {}

  public register(registry: IpcRegistry): void {
    registry.handle(getMailNotificationSettingsContract, async (): Promise<MailNotificationSettings> =>
      this.store.read(),
    );
    registry.handle(
      saveMailNotificationSettingsContract,
      async (settings: MailNotificationSettings): Promise<boolean> => {
        await this.store.save(settings);
        await this.onSaved();
        return true;
      },
    );
  }
}
