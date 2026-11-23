import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  type InputSignal,
  type Signal,
} from '@angular/core';
import {
  type AbstractControl,
  FormControl,
  FormRecord,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  type ValidationErrors,
  Validators,
} from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Checkbox } from '@pebble/components/checkbox/checkbox';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';
import { TextField } from '@pebble/components/text-field/text-field';
import { TextFieldType } from '@pebble/components/text-field/text-field-type';
import type { DialogButton } from '@shared/popups/dialog-button';
import { DialogButtonRole } from '@shared/popups/dialog-button-role';
import type { DialogField } from '@shared/popups/dialog-field';
import { DialogFieldKind } from '@shared/popups/dialog-field-kind';
import type { DialogPopupContent } from '@shared/popups/dialog-popup-content';

import { PopupSession } from '../../services/popup-session';

/**
 * A small form in a pop-up window: a permission prompt, a bookmark's details, clearing browsing
 * data. Text and select fields share one typed form record, checkboxes another.
 */
@Component({
  selector: 'app-popup-dialog',
  imports: [ReactiveFormsModule, DialogShell, Button, TextField, Checkbox, Select],
  templateUrl: './popup-dialog.html',
  styleUrl: './popup-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PopupDialog {
  public readonly content: InputSignal<DialogPopupContent> = input.required<DialogPopupContent>();

  protected readonly fieldKinds: typeof DialogFieldKind = DialogFieldKind;
  protected readonly passwordType: TextFieldType = TextFieldType.Password;
  protected readonly textType: TextFieldType = TextFieldType.Text;
  protected readonly texts: FormRecord<FormControl<string>>;
  protected readonly checks: FormRecord<FormControl<boolean>>;
  // Stand-ins for a field whose control is not built yet; the form is rebuilt before it renders.
  private readonly missing: FormControl<string>;
  private readonly missingCheck: FormControl<boolean>;
  protected readonly cancel: Signal<DialogButton | undefined> = computed<DialogButton | undefined>(
    (): DialogButton | undefined =>
      this.content().buttons.find((button: DialogButton): boolean => button.role === DialogButtonRole.Cancel),
  );

  public constructor(
    private readonly session: PopupSession,
    private readonly formBuilder: NonNullableFormBuilder,
  ) {
    this.texts = formBuilder.record<FormControl<string>>({});
    this.checks = formBuilder.record<FormControl<boolean>>({});
    this.missing = formBuilder.control<string>('');
    this.missingCheck = formBuilder.control<boolean>(false);
    // A new dialog brings new fields, so the form is rebuilt from what arrived.
    effect((): void => {
      this.rebuild(this.content().fields);
    });
  }

  protected variantOf(button: DialogButton): ButtonVariant {
    switch (button.role) {
      case DialogButtonRole.Primary:
        return ButtonVariant.Primary;
      case DialogButtonRole.Destructive:
        return ButtonVariant.Danger;
      case DialogButtonRole.Cancel:
        return ButtonVariant.Ghost;
      case DialogButtonRole.Secondary:
        return ButtonVariant.Secondary;
    }
  }

  protected textControl(id: string): FormControl<string> {
    return this.texts.controls[id] ?? this.missing;
  }

  protected checkControl(id: string): FormControl<boolean> {
    return this.checks.controls[id] ?? this.missingCheck;
  }

  protected optionsOf(field: DialogField): ReadonlyArray<SelectOption> {
    return field.options ?? [];
  }

  protected isDisabled(button: DialogButton): boolean {
    return button.role === DialogButtonRole.Primary && this.texts.invalid;
  }

  protected press(button: DialogButton): void {
    if (this.isDisabled(button)) {
      return;
    }
    if (button.role === DialogButtonRole.Cancel) {
      this.session.dismiss();
      return;
    }
    const values: Record<string, string> = { ...this.texts.getRawValue() };
    for (const [id, checked] of Object.entries(this.checks.getRawValue())) {
      values[id] = String(checked);
    }
    this.session.submit({ buttonId: button.id, values });
  }

  protected submit(): void {
    const primary: DialogButton | undefined = this.content().buttons.find(
      (button: DialogButton): boolean => button.role === DialogButtonRole.Primary,
    );
    if (primary !== undefined) {
      this.press(primary);
    }
  }

  protected close(): void {
    this.session.dismiss();
  }

  private rebuild(fields: ReadonlyArray<DialogField>): void {
    for (const id of Object.keys(this.texts.controls)) {
      this.texts.removeControl(id);
    }
    for (const id of Object.keys(this.checks.controls)) {
      this.checks.removeControl(id);
    }
    for (const field of fields) {
      if (field.kind === DialogFieldKind.Checkbox) {
        this.checks.addControl(field.id, this.formBuilder.control<boolean>(field.value === 'true'));
      } else {
        this.texts.addControl(
          field.id,
          this.formBuilder.control<string>(
            field.value,
            field.required === true
              ? (control: AbstractControl): ValidationErrors | null => Validators.required(control)
              : [],
          ),
        );
      }
    }
  }
}
