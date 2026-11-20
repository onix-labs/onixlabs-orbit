import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
  type Signal,
  viewChild,
} from '@angular/core';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Icon } from '@pebble/components/icon/icon';
import type { FindResult } from '@shared/browser/find-result';

import type { FindFormControls } from './find-form-controls';
import type { FindQuery } from './find-query';

/**
 * Finds text in the page: matches are highlighted as the user types, Enter and Shift-Enter move
 * between them, Escape closes the bar.
 */
@Component({
  selector: 'app-find-bar',
  imports: [ReactiveFormsModule, Button, Icon],
  templateUrl: './find-bar.html',
  styleUrl: './find-bar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FindBar {
  public readonly result: InputSignal<FindResult | undefined> = input<FindResult | undefined>(undefined);
  public readonly find: OutputEmitterRef<FindQuery> = output<FindQuery>();
  public readonly closed: OutputEmitterRef<void> = output();

  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly form: FormGroup<FindFormControls>;
  protected readonly count: Signal<string> = computed<string>((): string => {
    const result: FindResult | undefined = this.result();
    if (result === undefined) {
      return '';
    }
    return result.matches === 0 ? 'No matches' : `${String(result.activeMatch)} of ${String(result.matches)}`;
  });
  private readonly field: Signal<ElementRef<HTMLInputElement> | undefined> =
    viewChild<ElementRef<HTMLInputElement>>('field');

  public constructor(formBuilder: NonNullableFormBuilder) {
    this.form = formBuilder.group<FindFormControls>({ text: formBuilder.control<string>('') });
    afterNextRender((): void => {
      this.focus();
    });
  }

  /** Takes the keyboard, with what was typed selected, as Command-F does in other browsers. */
  public focus(): void {
    this.field()?.nativeElement.focus();
    this.field()?.nativeElement.select();
  }

  /** Moves to the next or previous match, as Command-G does. */
  public step(forward: boolean): void {
    const text: string = this.form.controls.text.value;
    if (text !== '') {
      this.find.emit({ text, forward, findNext: true });
    }
  }

  protected onInput(): void {
    this.find.emit({ text: this.form.controls.text.value, forward: true, findNext: false });
  }

  protected onEnter(event: Event): void {
    event.preventDefault();
    this.step(!(event instanceof KeyboardEvent && event.shiftKey));
  }
}
