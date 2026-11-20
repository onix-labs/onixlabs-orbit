import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, Inject, signal, type WritableSignal } from '@angular/core';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';
import { Notice } from '@pebble/components/notice/notice';
import { Spinner } from '@pebble/components/spinner/spinner';
import { TextField } from '@pebble/components/text-field/text-field';
import { TextFieldType } from '@pebble/components/text-field/text-field-type';
import { Intent } from '@pebble/core/intent';
import type { AccountId } from '@shared/accounts/account-id';
import { appSpecificPasswordPattern } from '@shared/accounts/app-specific-password-pattern';
import { SignInOutcome } from '@shared/accounts/sign-in-outcome';
import type { SignInResult } from '@shared/accounts/sign-in-result';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import type { AppleAccountControls } from './apple-account-controls';
import type { AppleAccountDialogData } from './apple-account-dialog-data';

const appleAccount: string = 'https://appleid.apple.com/account/manage';
const emailPattern: RegExp = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Connects an iCloud account (or signs one in again) with the Apple Account's email and an
 * app-specific password, with the steps to make one. Orbit checks them with iCloud before keeping
 * anything; the dialog stays open, saying why, when iCloud refuses them. Closes with the result.
 */
@Component({
  selector: 'app-icloud-dialog',
  imports: [ReactiveFormsModule, Button, DialogShell, Notice, Spinner, TextField],
  templateUrl: './icloud-dialog.html',
  styleUrl: './icloud-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ICloudDialog {
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly emailType: TextFieldType = TextFieldType.Email;
  protected readonly passwordType: TextFieldType = TextFieldType.Password;
  protected readonly danger: Intent = Intent.Danger;
  protected readonly form: FormGroup<AppleAccountControls>;
  protected readonly isReconnecting: boolean;
  protected readonly heading: string;
  protected readonly emailError: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly passwordError: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly failure: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly checking: WritableSignal<boolean> = signal<boolean>(false);

  private readonly accountId: AccountId | undefined;

  public constructor(
    formBuilder: NonNullableFormBuilder,
    private readonly bridge: OrbitBridge,
    private readonly dialogRef: DialogRef<SignInResult>,
    @Inject(DIALOG_DATA) data: AppleAccountDialogData | null,
  ) {
    this.accountId = data?.accountId;
    this.isReconnecting = this.accountId !== undefined;
    this.heading = this.isReconnecting ? 'Sign in to iCloud again' : 'Connect iCloud';
    this.form = formBuilder.group<AppleAccountControls>({
      email: formBuilder.control<string>({ value: data?.email ?? '', disabled: this.isReconnecting }),
      password: formBuilder.control<string>(''),
    });
  }

  protected async openAppleAccount(): Promise<void> {
    await this.bridge.app.openExternal({ url: appleAccount });
  }

  protected cancel(): void {
    this.dialogRef.close();
  }

  protected async submit(): Promise<void> {
    if (this.checking()) {
      return;
    }
    const email: string = this.form.controls.email.value.trim();
    const password: string = this.form.controls.password.value.replace(/\s+/g, '');
    this.emailError.set(emailPattern.test(email) ? undefined : 'Enter the email address of your Apple Account.');
    this.passwordError.set(
      appSpecificPasswordPattern.test(password)
        ? undefined
        : 'An app-specific password has 16 letters, like abcd-efgh-ijkl-mnop. Your Apple Account password won’t work here.',
    );
    if (this.emailError() !== undefined || this.passwordError() !== undefined) {
      return;
    }
    this.failure.set(undefined);
    this.checking.set(true);
    this.form.disable();
    try {
      const result: SignInResult = await this.bridge.accounts.connectICloud({
        email,
        password,
        accountId: this.accountId,
      });
      if (result.outcome === SignInOutcome.Added || result.outcome === SignInOutcome.Reconnected) {
        this.dialogRef.close(result);
        return;
      }
      this.failure.set(result.message);
    } catch {
      this.failure.set('Orbit could not check the password with iCloud. Try again.');
    } finally {
      this.checking.set(false);
      this.form.controls.password.enable();
      if (!this.isReconnecting) {
        this.form.controls.email.enable();
      }
    }
  }
}
