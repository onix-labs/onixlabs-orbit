import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, Inject } from '@angular/core';

import type { ConfirmOptions } from '../../services/confirm-options';
import { Button } from '../button/button';
import { ButtonVariant } from '../button/button-variant';
import { DialogShell } from '../dialog-shell/dialog-shell';

/**
 * The yes-or-no dialog {@link PebbleConfirm} opens. Closes with `true` when confirmed and `false`
 * when cancelled; Escape and the backdrop close it with no result.
 */
@Component({
  selector: 'pebble-confirm-dialog',
  imports: [Button, DialogShell],
  templateUrl: './confirm-dialog.html',
  styleUrl: './confirm-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialog {
  protected readonly confirmVariant: ButtonVariant;

  public constructor(
    @Inject(DIALOG_DATA) protected readonly options: ConfirmOptions,
    private readonly dialogRef: DialogRef<boolean>,
  ) {
    this.confirmVariant = options.destructive === true ? ButtonVariant.Danger : ButtonVariant.Primary;
  }

  protected answer(confirmed: boolean): void {
    this.dialogRef.close(confirmed);
  }
}
