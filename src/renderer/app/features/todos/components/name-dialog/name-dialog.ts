import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, Inject } from '@angular/core';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';
import { TextField } from '@pebble/components/text-field/text-field';

import type { NameDialogData } from '../../models/name-dialog-data';
import type { NameDialogControls } from './name-dialog-controls';

/**
 * Asks for a name, such as a section's, and closes with it (trimmed), or with nothing when
 * cancelled or left empty.
 */
@Component({
  selector: 'app-name-dialog',
  imports: [ReactiveFormsModule, Button, DialogShell, TextField],
  templateUrl: './name-dialog.html',
  styleUrl: './name-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NameDialog {
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly form: FormGroup<NameDialogControls>;

  public constructor(
    @Inject(DIALOG_DATA) protected readonly data: NameDialogData,
    formBuilder: NonNullableFormBuilder,
    private readonly dialogRef: DialogRef<string>,
  ) {
    this.form = formBuilder.group<NameDialogControls>({ name: formBuilder.control<string>(data.name) });
  }

  protected save(): void {
    const name: string = this.form.controls.name.value.trim();
    this.dialogRef.close(name === '' ? undefined : name.slice(0, 200));
  }

  protected close(): void {
    this.dialogRef.close();
  }
}
