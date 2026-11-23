import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, Inject, type OnInit, signal, type WritableSignal } from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';
import { Spinner } from '@pebble/components/spinner/spinner';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import type { SourceDialogData } from './source-dialog-data';

/**
 * A message as it was sent, headers and all, shown as text: nothing in it is ever read as markup.
 */
@Component({
  selector: 'app-source-dialog',
  imports: [Button, DialogShell, Spinner],
  templateUrl: './source-dialog.html',
  styleUrl: './source-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SourceDialog implements OnInit {
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly heading: string;
  protected readonly source: WritableSignal<string | undefined> = signal<string | undefined>(undefined);

  public constructor(
    @Inject(DIALOG_DATA) private readonly data: SourceDialogData,
    private readonly dialogRef: DialogRef<undefined>,
    private readonly bridge: OrbitBridge,
  ) {
    this.heading = `Source of “${data.subject || '(no subject)'}”`;
  }

  public ngOnInit(): void {
    void this.load();
  }

  protected close(): void {
    this.dialogRef.close(undefined);
  }

  private async load(): Promise<void> {
    try {
      this.source.set(await this.bridge.mail.getSource(this.data.ref));
    } catch {
      this.source.set('Orbit could not fetch the source of this message. Check your connection, then try again.');
    }
  }
}
