import type { DefaultBrowserState } from '@shared/browser/default-browser-state';
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';
import type { ComposeSettings } from '@shared/mail/compose-settings';
import type { DialogRef } from '@angular/cdk/dialog';
import type { ComponentType } from '@angular/cdk/overlay';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type OnInit,
  PendingTasks,
  signal,
  type WritableSignal,
} from '@angular/core';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Avatar } from '@pebble/components/avatar/avatar';
import { Badge } from '@pebble/components/badge/badge';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Card } from '@pebble/components/card/card';
import { Icon } from '@pebble/components/icon/icon';
import { List } from '@pebble/components/list/list';
import { ListItem } from '@pebble/components/list-item/list-item';
import { Notice } from '@pebble/components/notice/notice';
import { Switch } from '@pebble/components/switch/switch';
import { TextField } from '@pebble/components/text-field/text-field';
import { TextFieldType } from '@pebble/components/text-field/text-field-type';
import { Intent } from '@pebble/core/intent';
import { PebbleConfirm } from '@pebble/services/pebble-confirm';
import { PebbleDialog } from '@pebble/services/pebble-dialog';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import { AccountCapability } from '@shared/accounts/account-capability';
import { AccountProvider } from '@shared/accounts/account-provider';
import type { ConnectedAccount } from '@shared/accounts/connected-account';
import { googleClientIdPattern } from '@shared/accounts/google-client-id-pattern';
import { microsoftClientIdPattern } from '@shared/accounts/microsoft-client-id-pattern';
import { SignInOutcome } from '@shared/accounts/sign-in-outcome';
import type { SignInResult } from '@shared/accounts/sign-in-result';
import type { SignInSettings } from '@shared/accounts/sign-in-settings';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { MailSignature } from '@shared/mail/mail-signature';
import { firstValueFrom } from 'rxjs';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { CalendarServerDialog } from '../calendar-server-dialog/calendar-server-dialog';
import type { CalendarServerDialogData } from '../calendar-server-dialog/calendar-server-dialog-data';
import { ICloudDialog } from '../icloud-dialog/icloud-dialog';
import { MailServerDialog } from '../mail-server-dialog/mail-server-dialog';
import type { MailServerDialogData } from '../mail-server-dialog/mail-server-dialog-data';
import { SignatureDialog } from '../signature-dialog/signature-dialog';
import { AutoReplyDialog } from '../auto-reply-dialog/auto-reply-dialog';
import type { MailboxDialogData } from '../auto-reply-dialog/mailbox-dialog-data';
import { MailboxDialogResult } from '../auto-reply-dialog/mailbox-dialog-result';
import { MailRulesDialog } from '../mail-rules-dialog/mail-rules-dialog';
import { MailNotificationSettingsPanel } from '../mail-notification-settings/mail-notification-settings-panel';
import { MailStorageSettingsPanel } from '../mail-storage-settings/mail-storage-settings-panel';
import type { SignatureDialogData } from '../signature-dialog/signature-dialog-data';
import type { AppleAccountDialogData } from '../icloud-dialog/apple-account-dialog-data';
import { providerNames } from './provider-names';
import type { SignInSetupControls } from './sign-in-setup-controls';

const entraRegistrations: string =
  'https://entra.microsoft.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade';
const googleCredentials: string = 'https://console.cloud.google.com/apis/credentials';

/**
 * Settings › Accounts: the connected accounts (shared by mail, calendar and to-dos), adding,
 * signing in again and removing them, and the app registrations sign-in needs, with the steps to
 * create one.
 */
@Component({
  selector: 'app-accounts-settings',
  imports: [
    ReactiveFormsModule,
    Avatar,
    Badge,
    Button,
    Card,
    Icon,
    List,
    ListItem,
    MailNotificationSettingsPanel,
    MailStorageSettingsPanel,
    Select,
    Notice,
    Switch,
    TextField,
  ],
  templateUrl: './accounts-settings.html',
  styleUrl: './accounts-settings.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountsSettings implements OnInit {
  protected readonly providers: typeof AccountProvider = AccountProvider;
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly password: TextFieldType = TextFieldType.Password;
  protected readonly info: Intent = Intent.Info;
  protected readonly danger: Intent = Intent.Danger;
  protected readonly warning: Intent = Intent.Warning;
  protected readonly accounts: WritableSignal<ReadonlyArray<ConnectedAccount>> = signal<
    ReadonlyArray<ConnectedAccount>
  >([]);
  protected readonly setup: WritableSignal<SignInSettings | undefined> = signal<SignInSettings | undefined>(undefined);
  protected readonly signingIn: WritableSignal<AccountProvider | undefined> = signal<AccountProvider | undefined>(
    undefined,
  );
  protected readonly failure: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  /** Mail replies go below the quoted original rather than above it. */
  protected readonly replyBelowQuote: WritableSignal<boolean> = signal<boolean>(false);
  /** Whether Orbit is the Mac's mail app, and whether it can become it from here. */
  protected readonly defaultMailApp: WritableSignal<DefaultBrowserState | undefined> = signal<
    DefaultBrowserState | undefined
  >(undefined);
  /** How long a sent message is held for Undo, in seconds, as the select names it. */
  protected readonly undoSend: WritableSignal<string> = signal<string>('0');
  protected readonly undoSendOptions: ReadonlyArray<SelectOption> = [
    { value: '0', label: 'Off' },
    { value: '5', label: '5 seconds' },
    { value: '10', label: '10 seconds' },
    { value: '20', label: '20 seconds' },
    { value: '30', label: '30 seconds' },
  ];
  protected readonly microsoftError: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly googleError: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly form: FormGroup<SignInSetupControls>;

  public constructor(
    private readonly bridge: OrbitBridge,
    private readonly confirm: PebbleConfirm,
    private readonly dialogs: PebbleDialog,
    private readonly toasts: PebbleToasts,
    private readonly destroyRef: DestroyRef,
    private readonly pendingTasks: PendingTasks,
    formBuilder: NonNullableFormBuilder,
  ) {
    this.form = formBuilder.group<SignInSetupControls>({
      microsoftClientId: formBuilder.control<string>(''),
      googleClientId: formBuilder.control<string>(''),
      googleClientSecret: formBuilder.control<string>(''),
    });
  }

  public ngOnInit(): void {
    const unsubscribe: Unsubscribe = this.bridge.accounts.onChanged(
      (accounts: ReadonlyArray<ConnectedAccount>): void => {
        this.accounts.set(accounts);
      },
    );
    this.destroyRef.onDestroy(unsubscribe);
    // Tracked, so the page counts as settled (for tests) once the accounts are in.
    this.pendingTasks.run(async (): Promise<void> => this.load());
  }

  protected nameOf(provider: AccountProvider): string {
    return providerNames.get(provider) ?? provider;
  }

  protected signingInText(provider: AccountProvider): string {
    return provider === AccountProvider.Pretend
      ? 'Adding the pretend inbox…'
      : `Orbit opened ${this.nameOf(provider)}’s sign-in page in your web browser, where your password manager and passkeys work. Come back here once you have signed in.`;
  }

  protected async add(provider: AccountProvider): Promise<void> {
    this.failure.set(undefined);
    this.signingIn.set(provider);
    try {
      this.report(await this.bridge.accounts.add({ provider }));
    } catch {
      this.failure.set('Orbit could not start signing in. Try again.');
    } finally {
      this.signingIn.set(undefined);
    }
  }

  protected async addICloud(): Promise<void> {
    this.failure.set(undefined);
    await this.askForICloudPassword({});
  }

  protected async addMailServer(): Promise<void> {
    this.failure.set(undefined);
    await this.askForMailServer({});
  }

  protected async addCalendarServer(): Promise<void> {
    this.failure.set(undefined);
    await this.askForCalendarServer({});
  }

  protected async reconnect(account: ConnectedAccount): Promise<void> {
    this.failure.set(undefined);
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
    this.signingIn.set(account.provider);
    try {
      this.report(await this.bridge.accounts.reconnect({ accountId: account.id }));
    } finally {
      this.signingIn.set(undefined);
    }
  }

  protected async cancel(): Promise<void> {
    await this.bridge.accounts.cancelSignIn();
  }

  protected hasMail(account: ConnectedAccount): boolean {
    return account.capabilities.includes(AccountCapability.Mail);
  }

  /** Outlook, Gmail and the pretend inbox keep out-of-office replies and rules Orbit can reach. */
  protected hasMailboxSettings(account: ConnectedAccount): boolean {
    return (
      this.hasMail(account) &&
      (account.provider === AccountProvider.Microsoft ||
        account.provider === AccountProvider.Google ||
        account.provider === AccountProvider.Pretend)
    );
  }

  protected newPermissionText(account: ConnectedAccount): string {
    return account.provider === AccountProvider.Google
      ? 'Reconnect to change out-of-office replies and Gmail filters from Orbit. Mail and calendars work as they are.'
      : 'Reconnect to show Outlook category colours, and to use out-of-office replies and rules. Mail and calendars work as they are.';
  }

  protected async editAutoReply(account: ConnectedAccount): Promise<void> {
    await this.openMailboxDialog(
      account,
      AutoReplyDialog,
      `Out of office for ${account.email}`,
      'Out-of-office reply saved',
    );
  }

  protected async editRules(account: ConnectedAccount): Promise<void> {
    await this.openMailboxDialog(account, MailRulesDialog, `Rules for ${account.email}`, undefined);
  }

  /** Sets the signature the account's new messages end with. */
  protected async editSignature(account: ConnectedAccount): Promise<void> {
    let signatures: ReadonlyArray<MailSignature>;
    try {
      signatures = await this.bridge.mail.listSignatures();
    } catch {
      this.toasts.show('Orbit could not read the signature.', Intent.Danger);
      return;
    }
    const signature: MailSignature = signatures.find(
      (candidate: MailSignature): boolean => candidate.accountId === account.id,
    ) ?? { accountId: account.id, text: '', isOnReplies: false };
    const ref: DialogRef<boolean, SignatureDialog> = this.dialogs.open<boolean, SignatureDialogData, SignatureDialog>(
      SignatureDialog,
      { data: { email: account.email, signature }, label: `Signature for ${account.email}`, width: '32rem' },
    );
    if ((await firstValueFrom(ref.closed)) === true) {
      this.toasts.show('Signature saved', Intent.Success);
    }
  }

  protected async remove(account: ConnectedAccount): Promise<void> {
    const sure: boolean = await this.confirm.ask({
      heading: `Remove ${account.email}?`,
      message:
        'Orbit forgets its sign-in and the mail and calendars it keeps on this computer. They stay in the account itself, and you can add it again later.',
      confirmLabel: 'Remove',
      destructive: true,
    });
    if (sure && (await this.bridge.accounts.remove({ accountId: account.id }))) {
      this.toasts.show(`Removed ${account.email}`, Intent.Neutral);
    }
  }

  protected async saveSetup(): Promise<void> {
    const microsoft: string = this.form.controls.microsoftClientId.value.trim();
    const googleId: string = this.form.controls.googleClientId.value.trim();
    const googleSecret: string = this.form.controls.googleClientSecret.value.trim();
    this.microsoftError.set(
      microsoft === '' || microsoftClientIdPattern.test(microsoft)
        ? undefined
        : 'A client ID looks like 00000000-0000-0000-0000-000000000000.',
    );
    this.googleError.set(
      googleId === '' || googleClientIdPattern.test(googleId)
        ? undefined
        : 'A client ID ends in .apps.googleusercontent.com.',
    );
    if (this.microsoftError() !== undefined || this.googleError() !== undefined) {
      return;
    }
    const saved: SignInSettings = await this.bridge.accounts.updateSignInSettings({
      microsoftClientId: microsoft,
      googleClientId: googleId,
      ...(googleSecret === '' ? {} : { googleClientSecret: googleSecret }),
    });
    this.show(saved);
    this.toasts.show('Sign-in setup saved', Intent.Success);
  }

  protected async forgetGoogleSecret(): Promise<void> {
    this.show(await this.bridge.accounts.updateSignInSettings({ googleClientSecret: '' }));
  }

  protected async openEntra(): Promise<void> {
    await this.bridge.app.openExternal({ url: entraRegistrations });
  }

  protected async openGoogleConsole(): Promise<void> {
    await this.bridge.app.openExternal({ url: googleCredentials });
  }

  // The out-of-office and rules windows close asking to reconnect when the account lacks the
  // permission they need; that is the same sign-in as "Sign in" for a lapsed account.
  private async openMailboxDialog<TDialog>(
    account: ConnectedAccount,
    component: ComponentType<TDialog>,
    label: string,
    savedMessage: string | undefined,
  ): Promise<void> {
    const ref: DialogRef<MailboxDialogResult, TDialog> = this.dialogs.open<
      MailboxDialogResult,
      MailboxDialogData,
      TDialog
    >(component, {
      data: { accountId: account.id, email: account.email, provider: account.provider },
      label,
      width: '40rem',
    });
    const result: MailboxDialogResult | undefined = await firstValueFrom(ref.closed);
    if (result === MailboxDialogResult.Reconnect) {
      await this.reconnect(account);
    } else if (result === MailboxDialogResult.Saved && savedMessage !== undefined) {
      this.toasts.show(savedMessage, Intent.Success);
    }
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

  private async load(): Promise<void> {
    this.accounts.set(await this.bridge.accounts.list());
    this.show(await this.bridge.accounts.getSignInSettings());
    try {
      const settings: ComposeSettings = await this.bridge.mail.getComposeSettings();
      this.replyBelowQuote.set(settings.isReplyBelowQuote);
      this.undoSend.set(String(settings.undoSendSeconds));
      this.defaultMailApp.set(await this.bridge.mail.getDefaultMailApp());
    } catch {
      // The switch shows the default; changing it tries again.
    }
  }

  protected async setReplyBelowQuote(isReplyBelowQuote: boolean): Promise<void> {
    this.replyBelowQuote.set(isReplyBelowQuote);
    try {
      await this.bridge.mail.saveComposeSettings({ isReplyBelowQuote, undoSendSeconds: Number(this.undoSend()) });
    } catch {
      this.replyBelowQuote.set(!isReplyBelowQuote);
      this.toasts.show('Orbit could not keep that setting.', Intent.Danger);
    }
  }

  protected async makeDefaultMailApp(): Promise<void> {
    try {
      this.defaultMailApp.set(await this.bridge.mail.makeDefaultMailApp());
    } catch {
      this.toasts.show('Orbit could not become your mail app.', Intent.Danger);
    }
  }

  protected async setUndoSend(seconds: string): Promise<void> {
    const before: string = this.undoSend();
    this.undoSend.set(seconds);
    try {
      await this.bridge.mail.saveComposeSettings({
        isReplyBelowQuote: this.replyBelowQuote(),
        undoSendSeconds: Number(seconds),
      });
    } catch {
      this.undoSend.set(before);
      this.toasts.show('Orbit could not keep that setting.', Intent.Danger);
    }
  }

  private show(settings: SignInSettings): void {
    this.setup.set(settings);
    this.form.setValue({
      microsoftClientId: settings.microsoftClientId,
      googleClientId: settings.googleClientId,
      googleClientSecret: '',
    });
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
        this.failure.set(`${result.message} The steps are under Sign-in setup, below.`);
        return;
      case SignInOutcome.Failed:
        this.failure.set(result.message);
        return;
    }
  }
}
