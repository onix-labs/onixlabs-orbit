import {
  ChangeDetectionStrategy,
  Component,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
  signal,
  type WritableSignal,
} from '@angular/core';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { TextField } from '@pebble/components/text-field/text-field';
import { TextFieldType } from '@pebble/components/text-field/text-field-type';
import type { ModelPriceInfo } from '@shared/ai/model-price-info';
import { ModelPriceSource } from '@shared/ai/model-price-source';
import type { SetModelPriceRequest } from '@shared/ai/set-model-price-request';

import { describeModelPrice } from '../../services/describe-model-price';
import type { ModelPriceFormControls } from './model-price-form-controls';
import { readPrice } from './read-price';

/**
 * What each connected model costs, or "price unknown", with a way to enter a price for a model
 * Orbit's list does not know (or to correct one), and to go back to the listed price.
 */
@Component({
  selector: 'app-model-prices',
  imports: [Button, ReactiveFormsModule, TextField],
  templateUrl: './model-prices.html',
  styleUrl: './model-prices.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ModelPrices {
  public readonly prices: InputSignal<ReadonlyArray<ModelPriceInfo>> = input<ReadonlyArray<ModelPriceInfo>>([]);
  /** The price the user entered, or both prices `undefined` to forget it. */
  public readonly priceSet: OutputEmitterRef<SetModelPriceRequest> = output<SetModelPriceRequest>();

  protected readonly editing: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly error: WritableSignal<string> = signal<string>('');
  protected readonly form: FormGroup<ModelPriceFormControls>;
  protected readonly user: ModelPriceSource = ModelPriceSource.User;
  protected readonly local: ModelPriceSource = ModelPriceSource.Local;
  protected readonly number: TextFieldType = TextFieldType.Number;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;

  public constructor(formBuilder: NonNullableFormBuilder) {
    this.form = formBuilder.group<ModelPriceFormControls>({
      input: formBuilder.control<string>(''),
      output: formBuilder.control<string>(''),
    });
  }

  protected describe(price: ModelPriceInfo): string {
    return describeModelPrice(price);
  }

  protected edit(price: ModelPriceInfo): void {
    this.form.setValue({
      input: price.inputPerMillion === undefined ? '' : String(price.inputPerMillion),
      output: price.outputPerMillion === undefined ? '' : String(price.outputPerMillion),
    });
    this.error.set('');
    this.editing.set(price.model);
  }

  protected cancel(): void {
    this.editing.set(undefined);
  }

  protected save(model: string): void {
    const inputPerMillion: number = readPrice(this.form.controls.input.value);
    const outputPerMillion: number = readPrice(this.form.controls.output.value);
    if (Number.isNaN(inputPerMillion) || Number.isNaN(outputPerMillion)) {
      this.error.set('Each price is a number of dollars per million tokens, zero or more.');
      return;
    }
    this.editing.set(undefined);
    this.priceSet.emit({ model, inputPerMillion, outputPerMillion });
  }

  protected forget(model: string): void {
    this.priceSet.emit({ model, inputPerMillion: undefined, outputPerMillion: undefined });
  }
}
