import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  type InputSignal,
  type OnInit,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { Switch } from '@pebble/components/switch/switch';
import { Intent } from '@pebble/core/intent';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import { AccountCapability } from '@shared/accounts/account-capability';
import type { AccountId } from '@shared/accounts/account-id';
import type { ConnectedAccount } from '@shared/accounts/connected-account';
import { mailNotificationDefaults } from '@shared/mail/mail-notification-defaults';
import type { MailNotificationSettings } from '@shared/mail/mail-notification-settings';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';

/**
 * Settings for new-mail notifications: on or off, inbox only or the user's own folders too, the
 * preview, the sound, the Dock count, and each account on or off. The main process shows the
 * notifications, so they come with no window open.
 */
@Component({
  selector: 'app-mail-notification-settings',
  imports: [Switch],
  templateUrl: './mail-notification-settings-panel.html',
  styleUrl: './mail-notification-settings-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MailNotificationSettingsPanel implements OnInit {
  public readonly accounts: InputSignal<ReadonlyArray<ConnectedAccount>> =
    input.required<ReadonlyArray<ConnectedAccount>>();
  protected readonly settings: WritableSignal<MailNotificationSettings> =
    signal<MailNotificationSettings>(mailNotificationDefaults);
  protected readonly mailAccounts: Signal<ReadonlyArray<ConnectedAccount>> = computed<ReadonlyArray<ConnectedAccount>>(
    (): ReadonlyArray<ConnectedAccount> =>
      this.accounts().filter((account: ConnectedAccount): boolean =>
        account.capabilities.includes(AccountCapability.Mail),
      ),
  );

  public constructor(
    private readonly bridge: OrbitBridge,
    private readonly toasts: PebbleToasts,
  ) {}

  public ngOnInit(): void {
    void this.load();
  }

  protected isMuted(account: ConnectedAccount): boolean {
    return this.settings().mutedAccountIds.includes(account.id);
  }

  protected async setMuted(account: ConnectedAccount, isOn: boolean): Promise<void> {
    const others: ReadonlyArray<AccountId> = this.settings().mutedAccountIds.filter(
      (id: AccountId): boolean => id !== account.id,
    );
    await this.change({ mutedAccountIds: isOn ? others : [...others, account.id] });
  }

  protected async change(partial: Partial<MailNotificationSettings>): Promise<void> {
    const before: MailNotificationSettings = this.settings();
    const next: MailNotificationSettings = { ...before, ...partial };
    this.settings.set(next);
    try {
      await this.bridge.mail.saveNotificationSettings(next);
    } catch {
      this.settings.set(before);
      this.toasts.show('Orbit could not keep that setting.', Intent.Danger);
    }
  }

  private async load(): Promise<void> {
    try {
      this.settings.set(await this.bridge.mail.getNotificationSettings());
    } catch {
      // The switches show the defaults; changing one tries again.
    }
  }
}
