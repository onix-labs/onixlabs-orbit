import { DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';
import { Kbd } from '@pebble/components/kbd/kbd';

import { mailShortcutEntries } from './mail-shortcut-entries';
import type { ShortcutEntry } from './shortcut-entry';

/**
 * The help sheet ? opens: every mail shortcut and what it does.
 */
@Component({
  selector: 'app-shortcut-help',
  imports: [Button, DialogShell, Kbd],
  templateUrl: './shortcut-help.html',
  styleUrl: './shortcut-help.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShortcutHelp {
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly entries: ReadonlyArray<ShortcutEntry> = mailShortcutEntries;

  public constructor(private readonly dialogRef: DialogRef<undefined>) {}

  protected close(): void {
    this.dialogRef.close(undefined);
  }
}
