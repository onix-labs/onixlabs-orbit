import { ChangeDetectionStrategy, Component, output, type OutputEmitterRef } from '@angular/core';
import { type FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { TextField } from '@pebble/components/text-field/text-field';

import type { QuickAddControls } from './quick-add-controls';

/**
 * A line to type an event into, such as "Lunch with Sam Friday 1pm"; Return adds it.
 */
@Component({
  selector: 'app-quick-add',
  imports: [ReactiveFormsModule, TextField],
  templateUrl: './quick-add.html',
  styleUrl: './quick-add.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuickAdd {
  public readonly added: OutputEmitterRef<string> = output<string>();

  protected readonly form: FormGroup<QuickAddControls>;

  public constructor(formBuilder: NonNullableFormBuilder) {
    this.form = formBuilder.group<QuickAddControls>({ text: formBuilder.control<string>('') });
  }

  protected add(event: Event): void {
    event.preventDefault();
    const text: string = this.form.controls.text.value.trim();
    if (text !== '') {
      this.added.emit(text);
    }
    this.form.controls.text.setValue('');
  }
}
