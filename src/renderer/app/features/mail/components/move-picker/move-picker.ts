import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, computed, Inject, type Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';
import { Icon } from '@pebble/components/icon/icon';
import { TextField } from '@pebble/components/text-field/text-field';

import type { FolderChoice } from './folder-choice';
import type { MovePickerData } from './move-picker-data';

/**
 * Asks where to move messages (or a folder) to: every place they can go, by full path, narrowed as
 * the user types. Enter takes the first that matches. Closes with the choice, or nothing.
 */
@Component({
  selector: 'app-move-picker',
  imports: [ReactiveFormsModule, Button, DialogShell, Icon, TextField],
  templateUrl: './move-picker.html',
  styleUrl: './move-picker.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MovePicker {
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly filter: FormControl<string>;
  protected readonly matches: Signal<ReadonlyArray<FolderChoice>>;
  protected readonly heading: string;

  public constructor(
    formBuilder: NonNullableFormBuilder,
    @Inject(DIALOG_DATA) data: MovePickerData,
    private readonly dialogRef: DialogRef<FolderChoice | undefined>,
  ) {
    this.filter = formBuilder.control<string>('');
    const typed: Signal<string> = toSignal(this.filter.valueChanges, { initialValue: '' });
    this.heading = data.heading;
    this.matches = computed<ReadonlyArray<FolderChoice>>((): ReadonlyArray<FolderChoice> => {
      const words: string = typed().trim().toLowerCase();
      return data.choices.filter((choice: FolderChoice): boolean => choice.path.toLowerCase().includes(words));
    });
  }

  protected choose(choice: FolderChoice): void {
    this.dialogRef.close(choice);
  }

  protected chooseFirst(event: Event): void {
    event.preventDefault();
    const first: FolderChoice | undefined = this.matches()[0];
    if (first !== undefined) {
      this.choose(first);
    }
  }

  protected cancel(): void {
    this.dialogRef.close(undefined);
  }
}
