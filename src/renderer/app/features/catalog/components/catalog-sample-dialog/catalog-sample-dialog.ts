import { DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';
import { TextField } from '@pebble/components/text-field/text-field';

import type { CatalogSampleDialogControls } from './catalog-sample-dialog-controls';

/**
 * A sample dialog for the catalog: one field, closed with what was typed.
 */
@Component({
  selector: 'app-catalog-sample-dialog',
  imports: [ReactiveFormsModule, Button, DialogShell, TextField],
  templateUrl: './catalog-sample-dialog.html',
  styleUrl: './catalog-sample-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogSampleDialog {
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly form: FormGroup<CatalogSampleDialogControls>;

  public constructor(
    formBuilder: NonNullableFormBuilder,
    private readonly dialogRef: DialogRef<string>,
  ) {
    this.form = formBuilder.group<CatalogSampleDialogControls>({ name: formBuilder.control<string>('') });
  }

  protected cancel(): void {
    this.dialogRef.close();
  }

  protected save(): void {
    this.dialogRef.close(this.form.controls.name.value);
  }
}
