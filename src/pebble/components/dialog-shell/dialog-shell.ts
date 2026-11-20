import { DialogRef } from '@angular/cdk/dialog';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  input,
  type InputSignal,
  type InputSignalWithTransform,
  Optional,
  output,
  type OutputEmitterRef,
} from '@angular/core';

import { nextId } from '../../core/next-id';
import { CloseButton } from '../close-button/close-button';

/**
 * The frame of a Pebble dialog: a heading with a close button, a scrolling body (the projected
 * content) and a row of actions (content marked `pebbleDialogActions`). Opened through
 * {@link PebbleDialog}, the close button closes the dialog; anywhere else it emits `closeRequested`.
 *
 * ```html
 * <pebble-dialog heading="Add account">
 *   <pebble-text-field label="Email" [formControl]="email" />
 *   <button pebble-button type="button" pebbleDialogActions (click)="cancel()">Cancel</button>
 *   <button pebble-button variant="primary" type="submit" pebbleDialogActions>Add</button>
 * </pebble-dialog>
 * ```
 */
@Component({
  selector: 'pebble-dialog',
  imports: [CloseButton],
  templateUrl: './dialog-shell.html',
  styleUrl: './dialog-shell.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DialogShell {
  public readonly heading: InputSignal<string> = input.required<string>();
  public readonly closeLabel: InputSignal<string> = input<string>('Close');
  /** Hides the close button, for a dialog that must be answered with one of its actions. */
  public readonly hideClose: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });
  public readonly closeRequested: OutputEmitterRef<void> = output();

  protected readonly headingId: string = nextId('pebble-dialog-heading');

  public constructor(@Optional() private readonly dialogRef: DialogRef | null) {}

  protected close(): void {
    this.closeRequested.emit();
    this.dialogRef?.close();
  }
}
