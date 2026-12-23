import { Injectable, signal, type Signal, type WritableSignal } from '@angular/core';
import { Intent } from '@pebble/core/intent';
import { PebbleDialog } from '@pebble/services/pebble-dialog';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import { AccountProvider } from '@shared/accounts/account-provider';
import type { ConnectedAccount } from '@shared/accounts/connected-account';
import { SignInOutcome } from '@shared/accounts/sign-in-outcome';
import type { SignInResult } from '@shared/accounts/sign-in-result';
import { firstValueFrom } from 'rxjs';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';
import { CalendarServerDialog } from '../components/calendar-server-dialog/calendar-server-dialog';
import type { CalendarServerDialogData } from '../components/calendar-server-dialog/calendar-server-dialog-data';
import type { AppleAccountDialogData } from '../components/icloud-dialog/apple-account-dialog-data';
import { ICloudDialog } from '../components/icloud-dialog/icloud-dialog';
import { MailServerDialog } from '../components/mail-server-dialog/mail-server-dialog';
import type { MailServerDialogData } from '../components/mail-server-dialog/mail-server-dialog-data';

/**
 * Connects accounts, and signs in to them again: through the web browser, or by asking for a
 * password. Settings › Accounts and the setup wizard each have their own, so a failure shows only
 * where it happened.
 */
@Injectable()
export class AccountSignIn {
  /** The provider whose sign-in is under way. */
  public readonly signingIn: Signal<AccountProvider | undefined>;
  /** Why the last account was not connected, until dismissed. */
  public readonly failure: Signal<string | undefined>;

  private readonly current: WritableSignal<AccountProvider | undefined> = signal<AccountProvider | undefined>(
    undefined,
  );
  private readonly problem: WritableSignal<string | undefined> = signal<string | undefined>(undefined);

  public constructor(
    private readonly bridge: OrbitBridge,
    private readonly dialogs: PebbleDialog,
    private readonly toasts: PebbleToasts,
  ) {
    this.signingIn = this.current.asReadonly();
    this.failure = this.problem.asReadonly();
  }

  public dismissFailure(): void {
    this.problem.set(undefined);
  }

  public async add(provider: AccountProvider): Promise<void> {
    this.problem.set(undefined);
    this.current.set(provider);
    try {
      this.report(await this.bridge.accounts.add({ provider }));
    } catch {
      this.problem.set('Orbit could not start signing in. Try again.');
    } finally {
      this.current.set(undefined);
    }
  }

  public async addICloud(): Promise<void> {
    this.problem.set(undefined);
    await this.askForICloudPassword({});
  }

  public async addMailServer(): Promise<void> {
    this.problem.set(undefined);
    await this.askForMailServer({});
  }

  public async addCalendarServer(): Promise<void> {
    this.problem.set(undefined);
    await this.askForCalendarServer({});
  }

  public async reconnect(account: ConnectedAccount): Promise<void> {
    this.problem.set(undefined);
    if (account.provider === AccountProvider.CalDav) {
      await this.askForCalendarServer({ accountId: account.id, email: account.email });
      return;
    }
    if (account.provider === AccountProvider.ICloud) {
      await this.askForICloudPassword({ accountId: account.id, email: account.email });
      return;
    }
    if (account.provider === AccountProvider.Imap) {
      await this.askForMailServer({ accountId: account.id, email: account.email });
      return;
    }
    this.current.set(account.provider);
    try {
      this.report(await this.bridge.accounts.reconnect({ accountId: account.id }));
    } finally {
      this.current.set(undefined);
    }
  }

  public async cancel(): Promise<void> {
    await this.bridge.accounts.cancelSignIn();
  }

  private async askForMailServer(data: MailServerDialogData): Promise<void> {
    const result: SignInResult | undefined = await firstValueFrom(
      this.dialogs.open<SignInResult, MailServerDialogData, MailServerDialog>(MailServerDialog, {
        data,
        label: data.accountId === undefined ? 'Connect a mail account' : 'Sign in to your mail again',
        width: '40rem',
      }).closed,
    );
    if (result !== undefined) {
      this.report(result);
    }
  }

  private async askForCalendarServer(data: CalendarServerDialogData): Promise<void> {
    const result: SignInResult | undefined = await firstValueFrom(
      this.dialogs.open<SignInResult, CalendarServerDialogData, CalendarServerDialog>(CalendarServerDialog, {
        data,
        label: data.accountId === undefined ? 'Connect a calendar account' : 'Sign in to your calendars again',
        width: '36rem',
      }).closed,
    );
    if (result !== undefined) {
      this.report(result);
    }
  }

  private async askForICloudPassword(data: AppleAccountDialogData): Promise<void> {
    const result: SignInResult | undefined = await firstValueFrom(
      this.dialogs.open<SignInResult, AppleAccountDialogData, ICloudDialog>(ICloudDialog, {
        data,
        label: data.accountId === undefined ? 'Connect iCloud' : 'Sign in to iCloud again',
        width: '36rem',
      }).closed,
    );
    if (result !== undefined) {
      this.report(result);
    }
  }

  private report(result: SignInResult): void {
    switch (result.outcome) {
      case SignInOutcome.Added:
      case SignInOutcome.Reconnected:
        this.toasts.show(result.message, Intent.Success);
        return;
      case SignInOutcome.Cancelled:
        this.toasts.show(result.message, Intent.Neutral);
        return;
      case SignInOutcome.NotConfigured:
        this.problem.set(`${result.message} The steps are in Settings › Accounts, under Sign-in setup.`);
        return;
      case SignInOutcome.Failed:
        this.problem.set(result.message);
        return;
    }
  }
}
