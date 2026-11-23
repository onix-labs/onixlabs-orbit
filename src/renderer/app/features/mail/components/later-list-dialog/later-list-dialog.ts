import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, Inject, signal, type WritableSignal } from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';

import type { LaterLine } from './later-list-dialog-data';
import type { LaterListDialogData } from './later-list-dialog-options';
import type { LaterListChoice } from './later-list-choice';

/**
 * Messages set to send later, or snoozed: each with what can be done to it (edit, cancel, bring back).
 * Closes with the line and what was chosen.
 */
@Component({
  selector: 'app-later-list-dialog',
  imports: [Button, DialogShell],
  templateUrl: './later-list-dialog.html',
  styleUrl: './later-list-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LaterListDialog {
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly lines: WritableSignal<ReadonlyArray<LaterLine>>;

  public constructor(
    @Inject(DIALOG_DATA) protected readonly data: LaterListDialogData,
    private readonly dialogRef: DialogRef<LaterListChoice | undefined>,
  ) {
    this.lines = signal<ReadonlyArray<LaterLine>>(data.lines);
  }

  protected act(line: LaterLine, action: string): void {
    this.dialogRef.close({ id: line.id, action });
  }

  protected close(): void {
    this.dialogRef.close(undefined);
  }
}
