import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, Inject, signal, type WritableSignal } from '@angular/core';
import { FormControl, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';
import { TextField } from '@pebble/components/text-field/text-field';
import { mailFolderNameSchema } from '@shared/mail/mail-folder-name-schema';

import type { FolderNameDialogData } from './folder-name-dialog-data';

/**
 * Asks for a folder's name, for a new folder or a renamed one. Closes with the name, trimmed, or
 * nothing when cancelled; a name the services would refuse is explained rather than sent.
 */
@Component({
  selector: 'app-folder-name-dialog',
  imports: [ReactiveFormsModule, Button, DialogShell, TextField],
  templateUrl: './folder-name-dialog.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FolderNameDialog {
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly name: FormControl<string>;
  protected readonly problem: WritableSignal<string | undefined> = signal<string | undefined>(undefined);

  public constructor(
    formBuilder: NonNullableFormBuilder,
    @Inject(DIALOG_DATA) protected readonly data: FolderNameDialogData,
    private readonly dialogRef: DialogRef<string | undefined>,
  ) {
    this.name = formBuilder.control<string>(data.name);
  }

  protected save(event: Event): void {
    event.preventDefault();
    const checked: ReturnType<typeof mailFolderNameSchema.safeParse> = mailFolderNameSchema.safeParse(this.name.value);
    if (!checked.success) {
      this.problem.set('Give the folder a name of up to 120 characters, without a /.');
      return;
    }
    this.dialogRef.close(checked.data);
  }

  protected cancel(): void {
    this.dialogRef.close(undefined);
  }
}
