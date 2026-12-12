import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, Inject } from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';

import type { NotifyAttendeesData } from './notify-attendees-data';
import { NotifyAttendeesAnswer } from './notify-attendees-answer';

/**
 * Asks before a meeting the user organised is changed or deleted: "Send an update to attendees?",
 * with Send, Don't Send (where the calendar allows it) and Cancel. Closes with the answer, or with
 * none when cancelled.
 */
@Component({
  selector: 'app-notify-attendees-dialog',
  imports: [Button, DialogShell],
  templateUrl: './notify-attendees-dialog.html',
  styleUrl: './notify-attendees-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotifyAttendeesDialog {
  protected readonly sendVariant: ButtonVariant;
  protected readonly answers: typeof NotifyAttendeesAnswer = NotifyAttendeesAnswer;

  public constructor(
    @Inject(DIALOG_DATA) protected readonly data: NotifyAttendeesData,
    private readonly dialogRef: DialogRef<NotifyAttendeesAnswer>,
  ) {
    this.sendVariant = data.isDestructive ? ButtonVariant.Danger : ButtonVariant.Primary;
  }

  protected answer(answer: NotifyAttendeesAnswer | undefined): void {
    this.dialogRef.close(answer);
  }
}
