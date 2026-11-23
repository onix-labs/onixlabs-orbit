import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, Inject } from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';
import type { AttachmentPreview } from '@shared/mail/attachment-preview';
import { AttachmentPreviewKind } from '@shared/mail/attachment-preview-kind';

/**
 * Previews an attachment inside Orbit: a picture (only a checked PNG, JPEG, GIF or WebP, as a
 * `data:` address) or text, shown as text.
 */
@Component({
  selector: 'app-attachment-preview-dialog',
  imports: [Button, DialogShell],
  templateUrl: './attachment-preview-dialog.html',
  styleUrl: './attachment-preview-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AttachmentPreviewDialog {
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly image: AttachmentPreviewKind = AttachmentPreviewKind.Image;
  protected readonly text: AttachmentPreviewKind = AttachmentPreviewKind.Text;

  public constructor(
    @Inject(DIALOG_DATA) protected readonly preview: AttachmentPreview,
    private readonly dialogRef: DialogRef<undefined>,
  ) {}

  protected close(): void {
    this.dialogRef.close(undefined);
  }
}
