import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  Inject,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';
import { Notice } from '@pebble/components/notice/notice';
import { Spinner } from '@pebble/components/spinner/spinner';
import { Switch } from '@pebble/components/switch/switch';
import { TextField } from '@pebble/components/text-field/text-field';
import { TextFieldType } from '@pebble/components/text-field/text-field-type';
import { Intent } from '@pebble/core/intent';
import type { AccountId } from '@shared/accounts/account-id';
import type { ConnectCalDavResult } from '@shared/accounts/connect-caldav-result';
import { SignInOutcome } from '@shared/accounts/sign-in-outcome';
import type { SignInResult } from '@shared/accounts/sign-in-result';
import { normalizeCalDavAddress } from '@shared/calendar/caldav/normalize-caldav-address';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import type { CalendarServerControls } from './calendar-server-controls';
import type { CalendarServerDialogData } from './calendar-server-dialog-data';

const emailPattern: RegExp = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

/**
 * Connects any other calendar account over CalDAV (Fastmail, Nextcloud, Synology, Zoho, a work
 * server) with its address and password, or signs one in again. The server is found from the
 * email address where the provider says where it is, or typed. A server without encryption is
 * refused unless the user says, under a warning, that they understand; a server that sends Orbit on
 * to another host waits until the user confirms that host.
 */
@Component({
  selector: 'app-calendar-server-dialog',
  imports: [ReactiveFormsModule, Button, DialogShell, Notice, Spinner, Switch, TextField],
  templateUrl: './calendar-server-dialog.html',
  styleUrl: './calendar-server-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CalendarServerDialog {
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly emailType: TextFieldType = TextFieldType.Email;
  protected readonly passwordType: TextFieldType = TextFieldType.Password;
  protected readonly danger: Intent = Intent.Danger;
  protected readonly warning: Intent = Intent.Warning;
  protected readonly form: FormGroup<CalendarServerControls>;
  protected readonly isReconnecting: boolean;
  protected readonly heading: string;
  protected readonly failure: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly fieldError: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly checking: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly isUnencrypted: WritableSignal<boolean> = signal<boolean>(false);
  /** The host the server sent Orbit on to, waiting for the user to confirm it. */
  protected readonly redirectedTo: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  /** That host, as the user knows it. */
  protected readonly redirectedHost: Signal<string | undefined> = computed<string | undefined>(
    (): string | undefined => {
      const origin: string | undefined = this.redirectedTo();
      return origin !== undefined && URL.canParse(origin) ? new URL(origin).host : origin;
    },
  );

  private readonly accountId: AccountId | undefined;

  public constructor(
    formBuilder: NonNullableFormBuilder,
    private readonly bridge: OrbitBridge,
    private readonly dialogRef: DialogRef<SignInResult>,
    @Inject(DIALOG_DATA) data: CalendarServerDialogData | null,
  ) {
    this.accountId = data?.accountId;
    this.isReconnecting = this.accountId !== undefined;
    this.heading = this.isReconnecting ? 'Sign in to your calendars again' : 'Connect a calendar account';
    this.form = formBuilder.group<CalendarServerControls>({
      email: formBuilder.control<string>({ value: data?.email ?? '', disabled: this.isReconnecting }),
      password: formBuilder.control<string>(''),
      serverUrl: formBuilder.control<string>(''),
      username: formBuilder.control<string>(''),
      allowsUnencrypted: formBuilder.control<boolean>(false),
    });
    this.form.controls.serverUrl.valueChanges.subscribe((value: string): void => {
      this.isUnencrypted.set(normalizeCalDavAddress(value)?.startsWith('http:') === true);
      // A different server: whatever it sent Orbit on to no longer applies.
      this.redirectedTo.set(undefined);
    });
  }

  protected cancel(): void {
    this.dialogRef.close();
  }

  /** Lets the host the server sent Orbit on to have the password, and tries again. */
  protected async trust(): Promise<void> {
    const origin: string | undefined = this.redirectedTo();
    if (origin !== undefined) {
      await this.connect(origin);
    }
  }

  protected async submit(): Promise<void> {
    await this.connect(undefined);
  }

  private async connect(trustedOrigin: string | undefined): Promise<void> {
    if (this.checking()) {
      return;
    }
    const email: string = this.form.controls.email.value.trim();
    const password: string = this.form.controls.password.value;
    const serverUrl: string = this.form.controls.serverUrl.value.trim();
    const username: string = this.form.controls.username.value.trim();
    if (!emailPattern.test(email)) {
      this.fieldError.set('Enter your email address.');
      return;
    }
    if (password === '') {
      this.fieldError.set('Enter the password (or the app password your provider made for Orbit).');
      return;
    }
    if (serverUrl !== '' && normalizeCalDavAddress(serverUrl) === undefined) {
      this.fieldError.set(
        'Enter the server’s address, like caldav.example.com or https://cloud.example.com/remote.php/dav.',
      );
      return;
    }
    if (this.isUnencrypted() && !this.form.controls.allowsUnencrypted.value) {
      this.fieldError.set(
        'That server isn’t encrypted. Use its https: address, or say below that you understand the risk.',
      );
      return;
    }
    this.fieldError.set(undefined);
    this.failure.set(undefined);
    this.redirectedTo.set(undefined);
    this.checking.set(true);
    this.form.disable({ emitEvent: false });
    try {
      const result: ConnectCalDavResult = await this.bridge.accounts.connectCalDav({
        email,
        password,
        serverUrl: serverUrl === '' ? undefined : serverUrl,
        username: username === '' ? undefined : username,
        allowsUnencrypted: this.isUnencrypted() && this.form.controls.allowsUnencrypted.value,
        trustedOrigin,
        accountId: this.accountId,
      });
      if (result.outcome === SignInOutcome.Added || result.outcome === SignInOutcome.Reconnected) {
        this.dialogRef.close(result);
        return;
      }
      this.failure.set(result.message);
      this.redirectedTo.set(result.redirectedTo);
    } catch {
      this.failure.set('Orbit could not connect to the calendar server. Try again.');
    } finally {
      this.checking.set(false);
      this.form.enable({ emitEvent: false });
      if (this.isReconnecting) {
        this.form.controls.email.disable({ emitEvent: false });
      }
    }
  }
}
