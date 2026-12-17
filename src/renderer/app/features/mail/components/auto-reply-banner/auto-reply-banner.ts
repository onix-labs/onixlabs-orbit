import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type OnInit,
  PendingTasks,
  signal,
  type WritableSignal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Notice } from '@pebble/components/notice/notice';
import { Intent } from '@pebble/core/intent';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { ActiveAutoReply } from '@shared/mail/mailbox-settings/active-auto-reply';
import type { AutoReplyLoad } from '@shared/mail/mailbox-settings/auto-reply-load';
import { AutoReplyState } from '@shared/mail/mailbox-settings/auto-reply-state';
import { MailboxSettingsOutcome } from '@shared/mail/mailbox-settings/mailbox-settings-outcome';
import type { MailboxSettingsResult } from '@shared/mail/mailbox-settings/mailbox-settings-result';

import { AppPath } from '../../../../app-path';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';

/**
 * Says plainly, above the messages, which accounts are answering mail with an out-of-office reply
 * right now, with a way to turn it off or change it. It reads again whenever mail changes; the
 * main process reads each account's service at most every ten minutes.
 */
@Component({
  selector: 'app-auto-reply-banner',
  imports: [RouterLink, Button, Notice],
  templateUrl: './auto-reply-banner.html',
  styleUrl: './auto-reply-banner.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AutoReplyBanner implements OnInit {
  protected readonly info: Intent = Intent.Info;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly settingsPath: AppPath = AppPath.Settings;
  protected readonly active: WritableSignal<ReadonlyArray<ActiveAutoReply>> = signal<ReadonlyArray<ActiveAutoReply>>(
    [],
  );
  protected readonly failure: WritableSignal<string | undefined> = signal<string | undefined>(undefined);

  public constructor(
    private readonly bridge: OrbitBridge,
    private readonly destroyRef: DestroyRef,
    private readonly pendingTasks: PendingTasks,
  ) {}

  public ngOnInit(): void {
    const unsubscribe: Unsubscribe = this.bridge.mail.onChanged((): void => {
      void this.read();
    });
    this.destroyRef.onDestroy(unsubscribe);
    this.pendingTasks.run(async (): Promise<void> => this.read());
  }

  protected until(reply: ActiveAutoReply): string {
    if (reply.endsAt === undefined) {
      return '';
    }
    const formatted: string = new Date(reply.endsAt).toLocaleString(undefined, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
    });
    return ` until ${formatted}`;
  }

  protected async turnOff(reply: ActiveAutoReply): Promise<void> {
    this.failure.set(undefined);
    try {
      const load: AutoReplyLoad = await this.bridge.mail.mailboxSettings.getAutoReply({ accountId: reply.accountId });
      if (load.autoReply === undefined) {
        this.failure.set('Orbit couldn’t read the reply to turn it off. Change it in Settings › Accounts.');
        return;
      }
      const result: MailboxSettingsResult = await this.bridge.mail.mailboxSettings.saveAutoReply({
        accountId: reply.accountId,
        autoReply: { ...load.autoReply, state: AutoReplyState.Off },
      });
      if (result.outcome !== MailboxSettingsOutcome.Saved) {
        this.failure.set(
          result.message ?? 'The reply is still on. Reconnect the account in Settings › Accounts, then try again.',
        );
      }
    } catch {
      this.failure.set('Orbit couldn’t reach the service. The reply is still on.');
    }
    await this.read();
  }

  private async read(): Promise<void> {
    try {
      this.active.set(await this.bridge.mail.mailboxSettings.listActiveAutoReplies());
    } catch {
      // The banner only helps; when it can't be read it stays as it was.
    }
  }
}
