import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, Inject, signal, type WritableSignal } from '@angular/core';
import { FormControl, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';

import type { WhenDialogData } from './when-dialog-data';

/**
 * Asks when, for Send Later or Snooze: a few ready-made times, or one of the user's own. Closes
 * with the time (ISO 8601), never one in the past, or nothing when cancelled.
 */
@Component({
  selector: 'app-when-dialog',
  imports: [ReactiveFormsModule, Button, DialogShell],
  templateUrl: './when-dialog.html',
  styleUrl: './when-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WhenDialog {
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly own: FormControl<string>;
  protected readonly problem: WritableSignal<string | undefined> = signal<string | undefined>(undefined);

  public constructor(
    formBuilder: NonNullableFormBuilder,
    @Inject(DIALOG_DATA) protected readonly data: WhenDialogData,
    private readonly dialogRef: DialogRef<string | undefined>,
  ) {
    this.own = formBuilder.control<string>('');
  }

  protected choose(at: string): void {
    this.dialogRef.close(at);
  }

  protected chooseOwn(event: Event): void {
    event.preventDefault();
    const at: number = Date.parse(this.own.value);
    if (Number.isNaN(at) || at <= Date.now()) {
      this.problem.set('Choose a time that hasn’t passed.');
      return;
    }
    this.dialogRef.close(new Date(at).toISOString());
  }

  protected cancel(): void {
    this.dialogRef.close(undefined);
  }
}
