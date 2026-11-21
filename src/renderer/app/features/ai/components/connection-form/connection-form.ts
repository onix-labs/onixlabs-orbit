import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
  signal,
  untracked,
  type WritableSignal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import type { SelectOption } from '@pebble/components/select/select-option';
import { Select } from '@pebble/components/select/select';
import { TextField } from '@pebble/components/text-field/text-field';
import { TextFieldType } from '@pebble/components/text-field/text-field-type';
import type { AiConnection } from '@shared/ai/ai-connection';
import { AiPreset } from '@shared/ai/ai-preset';
import type { AiPresetInfo } from '@shared/ai/ai-preset-info';
import { aiPresets } from '@shared/ai/ai-presets';
import { findAiPreset } from '@shared/ai/find-ai-preset';
import { isAllowedPresetAddress } from '@shared/ai/is-allowed-preset-address';
import { isSameAiServer } from '@shared/ai/is-same-ai-server';
import { isAllowedBaseUrl } from '@shared/ai/is-allowed-base-url';

import type { ConnectionFormControls } from './connection-form-controls';
import type { ConnectionFormValue } from './connection-form-value';

function presetOf(value: string): AiPresetInfo {
  return (
    aiPresets.find((info: AiPresetInfo): boolean => {
      const preset: string = info.preset;
      return preset === value;
    }) ?? findAiPreset(AiPreset.Custom)
  );
}

/**
 * Adds or edits an AI connection. Picking a preset fills in its address and models. The key field
 * is cleared as soon as the form is sent: the key goes to the main process and is never shown
 * again.
 */
@Component({
  selector: 'app-connection-form',
  imports: [Button, ReactiveFormsModule, Select, TextField],
  templateUrl: './connection-form.html',
  styleUrl: './connection-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConnectionForm {
  public readonly connection: InputSignal<AiConnection | undefined> = input<AiConnection | undefined>(undefined);
  public readonly submitted: OutputEmitterRef<ConnectionFormValue> = output<ConnectionFormValue>();
  public readonly cancelled: OutputEmitterRef<void> = output();

  protected readonly form: FormGroup<ConnectionFormControls>;
  protected readonly presetOptions: ReadonlyArray<SelectOption> = aiPresets.map((info: AiPresetInfo): SelectOption => ({
    value: info.preset,
    label: info.label,
  }));
  protected readonly password: TextFieldType = TextFieldType.Password;
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly preset: WritableSignal<AiPresetInfo> = signal<AiPresetInfo>(findAiPreset(AiPreset.Anthropic));
  protected readonly keyError: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly addressError: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly labelError: WritableSignal<string | undefined> = signal<string | undefined>(undefined);

  public constructor(formBuilder: NonNullableFormBuilder, destroyRef: DestroyRef) {
    this.form = formBuilder.group<ConnectionFormControls>({
      preset: formBuilder.control<string>(AiPreset.Anthropic),
      label: formBuilder.control<string>(''),
      baseUrl: formBuilder.control<string>(''),
      apiKey: formBuilder.control<string>(''),
      defaultModel: formBuilder.control<string>(''),
      models: formBuilder.control<string>(''),
    });
    this.fill(this.preset());
    this.form.controls.preset.valueChanges.pipe(takeUntilDestroyed(destroyRef)).subscribe((value: string): void => {
      const info: AiPresetInfo = presetOf(value);
      this.preset.set(info);
      if (this.connection() === undefined) {
        this.fill(info);
      }
    });
    // The form lives outside the signal graph, so an edited connection is copied into it.
    effect((): void => {
      const connection: AiConnection | undefined = this.connection();
      untracked((): void => {
        if (connection === undefined) {
          this.form.controls.preset.enable({ emitEvent: false });
          return;
        }
        this.preset.set(findAiPreset(connection.preset));
        this.form.setValue(
          {
            preset: connection.preset,
            label: connection.label,
            baseUrl: connection.baseUrl,
            apiKey: '',
            defaultModel: connection.defaultModel,
            models: connection.models.join(', '),
          },
          { emitEvent: false },
        );
        this.form.controls.preset.disable({ emitEvent: false });
      });
    });
  }

  protected keyHint(): string {
    return this.connection()?.hasKey === true
      ? 'Leave empty to keep the key Orbit already has.'
      : this.preset().keyHint;
  }

  protected submit(): void {
    const value: ConnectionFormValue = {
      preset: this.preset().preset,
      label: this.form.controls.label.value.trim(),
      baseUrl: this.form.controls.baseUrl.value.trim(),
      apiKey: this.form.controls.apiKey.value.trim() === '' ? undefined : this.form.controls.apiKey.value.trim(),
      models: this.form.controls.models.value
        .split(',')
        .map((model: string): string => model.trim())
        .filter((model: string): boolean => model !== ''),
      defaultModel: this.form.controls.defaultModel.value.trim(),
    };
    this.labelError.set(value.label === '' ? 'Give the connection a name.' : undefined);
    this.addressError.set(this.findAddressError(value));
    this.keyError.set(this.findKeyError(value));
    if (this.labelError() !== undefined || this.addressError() !== undefined || this.keyError() !== undefined) {
      return;
    }
    this.submitted.emit(value);
    this.form.controls.apiKey.setValue('');
  }

  private findAddressError(value: ConnectionFormValue): string | undefined {
    if (!isAllowedBaseUrl(value.baseUrl)) {
      return 'Use an HTTPS address, or HTTP only to this computer.';
    }
    if (!isAllowedPresetAddress(value.preset, value.baseUrl)) {
      return `${this.preset().label} connects only to its own server. Use Custom for another one.`;
    }
    return undefined;
  }

  private findKeyError(value: ConnectionFormValue): string | undefined {
    if (value.apiKey !== undefined) {
      return undefined;
    }
    const connection: AiConnection | undefined = this.connection();
    if (connection === undefined) {
      return this.preset().needsKey ? 'This service needs a key.' : undefined;
    }
    // The saved key only goes to the server it was typed for, so a new server needs it again.
    if (connection.hasKey && !isSameAiServer(connection.baseUrl, value.baseUrl)) {
      return 'Type the key again for the new address. Orbit only sends a key to the server it was saved for.';
    }
    return undefined;
  }

  private fill(info: AiPresetInfo): void {
    this.form.patchValue(
      {
        label: info.preset === AiPreset.Custom ? '' : info.label,
        baseUrl: info.baseUrl,
        defaultModel: info.defaultModel,
        models: info.models.join(', '),
      },
      { emitEvent: false },
    );
  }
}
