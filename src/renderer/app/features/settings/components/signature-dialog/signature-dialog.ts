import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, Inject, signal, type WritableSignal } from '@angular/core';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';
import { Switch } from '@pebble/components/switch/switch';
import { TextArea } from '@pebble/components/text-area/text-area';
import type { MailSignature } from '@shared/mail/mail-signature';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import type { SignatureDialogData } from './signature-dialog-data';
import type { SignatureFormControls } from './signature-form-controls';

/**
 * Sets an account's mail signature: the text new messages end with, and whether replies and
 * forwards get it too. Closes with `true` once it is kept.
 */
@Component({
  selector: 'app-signature-dialog',
  imports: [ReactiveFormsModule, Button, DialogShell, Switch, TextArea],
  templateUrl: './signature-dialog.html',
  styleUrl: './signature-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SignatureDialog {
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly form: FormGroup<SignatureFormControls>;
  protected readonly heading: string;
  protected readonly failure: WritableSignal<string | undefined> = signal<string | undefined>(undefined);

  public constructor(
    formBuilder: NonNullableFormBuilder,
    @Inject(DIALOG_DATA) private readonly data: SignatureDialogData,
    private readonly dialogRef: DialogRef<boolean>,
    private readonly bridge: OrbitBridge,
  ) {
    this.heading = `Signature for ${data.email}`;
    this.form = formBuilder.group<SignatureFormControls>({
      text: formBuilder.control<string>(data.signature.text),
      isOnReplies: formBuilder.control<boolean>(data.signature.isOnReplies),
    });
  }

  protected async save(): Promise<void> {
    const signature: MailSignature = {
      accountId: this.data.signature.accountId,
      text: this.form.controls.text.value.slice(0, 4000),
      isOnReplies: this.form.controls.isOnReplies.value,
    };
    try {
      await this.bridge.mail.saveSignature(signature);
      this.dialogRef.close(true);
    } catch {
      this.failure.set('Orbit could not keep the signature. Try again in a moment.');
    }
  }

  protected cancel(): void {
    this.dialogRef.close(false);
  }
}
