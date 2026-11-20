import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, Inject } from '@angular/core';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';
import { TextField } from '@pebble/components/text-field/text-field';

import type { NotebookNameControls } from './notebook-name-controls';
import type { NotebookNameData } from './notebook-name-data';

/**
 * Asks for a notebook's name, to create, rename or add a section. Closes with the name, trimmed,
 * or nothing when cancelled.
 */
@Component({
  selector: 'app-notebook-name-dialog',
  imports: [ReactiveFormsModule, Button, DialogShell, TextField],
  templateUrl: './notebook-name-dialog.html',
  styleUrl: './notebook-name-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotebookNameDialog {
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly form: FormGroup<NotebookNameControls>;

  public constructor(
    formBuilder: NonNullableFormBuilder,
    private readonly dialogRef: DialogRef<string>,
    @Inject(DIALOG_DATA) protected readonly data: NotebookNameData,
  ) {
    this.form = formBuilder.group<NotebookNameControls>({
      name: formBuilder.control<string>(data.name, [Validators.required.bind(Validators)]),
    });
  }

  protected cancel(): void {
    this.dialogRef.close();
  }

  protected save(): void {
    const name: string = this.form.controls.name.value.trim();
    if (name !== '') {
      this.dialogRef.close(name.slice(0, 120));
    }
  }
}
