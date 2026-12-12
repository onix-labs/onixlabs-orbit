import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, Inject, signal, type WritableSignal } from '@angular/core';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';
import { Notice } from '@pebble/components/notice/notice';
import { TextField } from '@pebble/components/text-field/text-field';
import { Intent } from '@pebble/core/intent';
import { todoTagSchema } from '@shared/todos/todo-tag-schema';

import type { RenameTagData } from '../../models/rename-tag-data';
import type { TodosStore } from '../../services/todos-store';
import type { RenameTagControls } from './rename-tag-controls';

/**
 * Renames a tag on every to-do that has it, in every list. A name already in use merges the two.
 */
@Component({
  selector: 'app-rename-tag-dialog',
  imports: [ReactiveFormsModule, Button, DialogShell, Notice, TextField],
  templateUrl: './rename-tag-dialog.html',
  styleUrl: './rename-tag-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RenameTagDialog {
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly danger: Intent = Intent.Danger;
  protected readonly form: FormGroup<RenameTagControls>;
  protected readonly tag: string;
  protected readonly isBusy: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly error: WritableSignal<string | undefined> = signal<string | undefined>(undefined);

  private readonly store: TodosStore;

  public constructor(
    @Inject(DIALOG_DATA) data: RenameTagData,
    formBuilder: NonNullableFormBuilder,
    private readonly dialogRef: DialogRef<boolean>,
  ) {
    this.store = data.store;
    this.tag = data.tag;
    this.form = formBuilder.group<RenameTagControls>({ name: formBuilder.control<string>(data.tag) });
  }

  protected async save(): Promise<void> {
    const name: string = this.form.controls.name.value.trim().replace(/^#/, '');
    if (name === this.tag) {
      this.dialogRef.close(false);
      return;
    }
    if (!todoTagSchema.safeParse(name).success) {
      this.error.set('A tag is one word of up to 40 letters, without spaces, commas or #.');
      return;
    }
    this.isBusy.set(true);
    this.error.set(undefined);
    try {
      await this.store.renameTag(this.tag, name);
      this.dialogRef.close(true);
    } catch {
      this.error.set('Orbit couldn’t rename the tag.');
    } finally {
      this.isBusy.set(false);
    }
  }

  protected close(): void {
    this.dialogRef.close(false);
  }
}
