import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
  type Signal,
} from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';

/**
 * The model a conversation answers with, picked from the models the agent's connection offers
 * (each with its price), and a way to ask the service for its current list. Presentational, so the
 * assistant page and anything else showing a conversation can use it with a `ChatStore`.
 */
@Component({
  selector: 'app-model-picker',
  imports: [Button, Select],
  templateUrl: './model-picker.html',
  styleUrl: './model-picker.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ModelPicker {
  public readonly options: InputSignal<ReadonlyArray<SelectOption>> = input<ReadonlyArray<SelectOption>>([]);
  public readonly value: InputSignal<string | undefined> = input<string | undefined>(undefined);
  /** The agent's own model, marked in the menu as the default. */
  public readonly agentModel: InputSignal<string | undefined> = input<string | undefined>(undefined);
  public readonly isRefreshing: InputSignal<boolean> = input<boolean>(false);
  public readonly chosen: OutputEmitterRef<string> = output<string>();
  public readonly refreshed: OutputEmitterRef<void> = output();

  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly menu: Signal<ReadonlyArray<SelectOption>> = computed<ReadonlyArray<SelectOption>>(
    (): ReadonlyArray<SelectOption> => {
      const value: string | undefined = this.value();
      const options: ReadonlyArray<SelectOption> = this.options().map((option: SelectOption): SelectOption =>
        option.value === this.agentModel() ? { ...option, label: `${option.label} (agent's default)` } : option,
      );
      // A model the connection no longer lists still shows, so the menu never claims another.
      return value === undefined || options.some((option: SelectOption): boolean => option.value === value)
        ? options
        : [{ value, label: value }, ...options];
    },
  );

  protected choose(value: string): void {
    if (value !== '' && value !== this.value()) {
      this.chosen.emit(value);
    }
  }
}
