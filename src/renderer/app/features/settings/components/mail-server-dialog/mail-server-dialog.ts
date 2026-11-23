import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, Inject, signal, type WritableSignal } from '@angular/core';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';
import { Notice } from '@pebble/components/notice/notice';
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';
import { Spinner } from '@pebble/components/spinner/spinner';
import { Switch } from '@pebble/components/switch/switch';
import { TextField } from '@pebble/components/text-field/text-field';
import { TextFieldType } from '@pebble/components/text-field/text-field-type';
import { Intent } from '@pebble/core/intent';
import type { AccountId } from '@shared/accounts/account-id';
import { SignInOutcome } from '@shared/accounts/sign-in-outcome';
import type { SignInResult } from '@shared/accounts/sign-in-result';
import { ConnectionSecurity } from '@shared/mail/connection-security';
import type { MailServerGuess } from '@shared/mail/mail-server-guess';
import type { MailServerSettings } from '@shared/mail/mail-server-settings';
import type { ServerEndpoint } from '@shared/mail/server-endpoint';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import type { MailServerControls } from './mail-server-controls';
import type { MailServerDialogData } from './mail-server-dialog-data';

const emailPattern: RegExp = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;
const hostPattern: RegExp = /^[A-Za-z0-9.:[\]-]{1,253}$/;

const securities: ReadonlySet<string> = new Set<string>(Object.values(ConnectionSecurity));
const unencrypted: string = ConnectionSecurity.None;

function isSecurity(value: string): value is ConnectionSecurity {
  return securities.has(value);
}

/**
 * Connects any other mail account (iCloud has its own dialog) with its address and password, or
 * signs one in again. Orbit suggests the servers and the user can change them. A server that isn't
 * encrypted is refused unless the user says, under a warning, that they understand.
 */
@Component({
  selector: 'app-mail-server-dialog',
  imports: [ReactiveFormsModule, Button, DialogShell, Notice, Select, Spinner, Switch, TextField],
  templateUrl: './mail-server-dialog.html',
  styleUrl: './mail-server-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MailServerDialog {
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly emailType: TextFieldType = TextFieldType.Email;
  protected readonly passwordType: TextFieldType = TextFieldType.Password;
  protected readonly danger: Intent = Intent.Danger;
  protected readonly securityOptions: ReadonlyArray<SelectOption> = [
    { value: ConnectionSecurity.Tls, label: 'SSL/TLS' },
    { value: ConnectionSecurity.StartTls, label: 'STARTTLS' },
    { value: ConnectionSecurity.None, label: 'None (not encrypted)' },
  ];
  protected readonly form: FormGroup<MailServerControls>;
  protected readonly isReconnecting: boolean;
  protected readonly heading: string;
  protected readonly showServers: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly isKnown: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly failure: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly fieldError: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly checking: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly isUnencrypted: WritableSignal<boolean> = signal<boolean>(false);

  private readonly accountId: AccountId | undefined;
  private guessedFor: string = '';

  public constructor(
    formBuilder: NonNullableFormBuilder,
    private readonly bridge: OrbitBridge,
    private readonly dialogRef: DialogRef<SignInResult>,
    @Inject(DIALOG_DATA) data: MailServerDialogData | null,
  ) {
    this.accountId = data?.accountId;
    this.isReconnecting = this.accountId !== undefined;
    this.heading = this.isReconnecting ? 'Sign in to your mail again' : 'Connect a mail account';
    this.form = formBuilder.group<MailServerControls>({
      email: formBuilder.control<string>({ value: data?.email ?? '', disabled: this.isReconnecting }),
      password: formBuilder.control<string>(''),
      username: formBuilder.control<string>(''),
      imapHost: formBuilder.control<string>(''),
      imapPort: formBuilder.control<string>('993'),
      imapSecurity: formBuilder.control<string>(ConnectionSecurity.Tls),
      smtpHost: formBuilder.control<string>(''),
      smtpPort: formBuilder.control<string>('587'),
      smtpSecurity: formBuilder.control<string>(ConnectionSecurity.StartTls),
      allowsUnencrypted: formBuilder.control<boolean>(false),
    });
    this.form.valueChanges.subscribe((): void => {
      this.isUnencrypted.set(
        this.form.controls.imapSecurity.value === unencrypted || this.form.controls.smtpSecurity.value === unencrypted,
      );
    });
  }

  protected cancel(): void {
    this.dialogRef.close();
  }

  /** Shows the server settings, filled with what Orbit suggests for the address. */
  protected async editServers(): Promise<void> {
    await this.fillGuess();
    this.showServers.set(true);
  }

  protected async submit(): Promise<void> {
    if (this.checking()) {
      return;
    }
    const email: string = this.form.controls.email.value.trim();
    const password: string = this.form.controls.password.value;
    if (!emailPattern.test(email)) {
      this.fieldError.set('Enter your email address.');
      return;
    }
    if (password === '') {
      this.fieldError.set('Enter the password (or the app password your provider made for Orbit).');
      return;
    }
    if (!this.showServers()) {
      await this.fillGuess();
    }
    const settings: MailServerSettings | string = this.settings();
    if (typeof settings === 'string') {
      this.showServers.set(true);
      this.fieldError.set(settings);
      return;
    }
    this.fieldError.set(undefined);
    this.failure.set(undefined);
    this.checking.set(true);
    this.form.disable({ emitEvent: false });
    try {
      const result: SignInResult = await this.bridge.accounts.connectMailServer({
        email,
        password,
        settings,
        accountId: this.accountId,
      });
      if (result.outcome === SignInOutcome.Added || result.outcome === SignInOutcome.Reconnected) {
        this.dialogRef.close(result);
        return;
      }
      this.failure.set(result.message);
      // What was suggested didn't work: the settings show, to check.
      this.showServers.set(true);
    } catch {
      this.failure.set('Orbit could not sign in to the mail server. Try again.');
    } finally {
      this.checking.set(false);
      this.form.enable({ emitEvent: false });
      if (this.isReconnecting) {
        this.form.controls.email.disable({ emitEvent: false });
      }
    }
  }

  private async fillGuess(): Promise<void> {
    const email: string = this.form.controls.email.value.trim();
    if (!emailPattern.test(email) || email.toLowerCase() === this.guessedFor) {
      return;
    }
    let guess: MailServerGuess;
    try {
      guess = await this.bridge.accounts.guessMailServers({ email });
    } catch {
      return;
    }
    this.guessedFor = email.toLowerCase();
    this.isKnown.set(guess.isKnown);
    this.form.patchValue({
      username: guess.settings.imapUsername,
      imapHost: guess.settings.imap.host,
      imapPort: String(guess.settings.imap.port),
      imapSecurity: guess.settings.imap.security,
      smtpHost: guess.settings.smtp.host,
      smtpPort: String(guess.settings.smtp.port),
      smtpSecurity: guess.settings.smtp.security,
    });
  }

  // The settings as typed, or what is wrong with them.
  private settings(): MailServerSettings | string {
    const controls: MailServerControls = this.form.controls;
    const imap: ServerEndpoint | string = this.endpoint(
      'incoming',
      controls.imapHost.value,
      controls.imapPort.value,
      controls.imapSecurity.value,
    );
    const smtp: ServerEndpoint | string = this.endpoint(
      'outgoing',
      controls.smtpHost.value,
      controls.smtpPort.value,
      controls.smtpSecurity.value,
    );
    if (typeof imap === 'string') {
      return imap;
    }
    if (typeof smtp === 'string') {
      return smtp;
    }
    const typed: string = controls.username.value.trim();
    const username: string = typed === '' ? controls.email.value.trim() : typed;
    const isUnencrypted: boolean =
      imap.security === ConnectionSecurity.None || smtp.security === ConnectionSecurity.None;
    if (isUnencrypted && !controls.allowsUnencrypted.value) {
      return 'That server isn’t encrypted. Choose SSL/TLS or STARTTLS, or say below that you understand the risk.';
    }
    return { imap, smtp, imapUsername: username, smtpUsername: username, allowsUnencrypted: isUnencrypted };
  }

  private endpoint(which: string, host: string, port: string, security: string): ServerEndpoint | string {
    const number: number = Number(port.trim());
    if (!hostPattern.test(host.trim())) {
      return `Enter the ${which} server’s name, like mail.example.com.`;
    }
    if (!Number.isInteger(number) || number < 1 || number > 65_535) {
      return `The ${which} server’s port is a number from 1 to 65535.`;
    }
    if (!isSecurity(security)) {
      return `Choose how the ${which} server is protected.`;
    }
    return { host: host.trim(), port: number, security };
  }
}
