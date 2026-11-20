import {
  ChangeDetectionStrategy,
  Component,
  effect,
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
import { Icon } from '@pebble/components/icon/icon';
import { TabCommand } from '@shared/browser/tab-command';
import type { TabState } from '@shared/browser/tab-state';

import type { AddressFormControls } from './address-form-controls';

/**
 * Back, forward, reload and the address of the active tab. Shows the page's address unless the
 * user is typing a new one.
 */
@Component({
  selector: 'app-address-bar',
  imports: [ReactiveFormsModule, Button, Icon],
  templateUrl: './address-bar.html',
  styleUrl: './address-bar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddressBar {
  public readonly tab: InputSignal<TabState | undefined> = input<TabState | undefined>(undefined);
  public readonly navigate: OutputEmitterRef<string> = output<string>();
  public readonly runCommand: OutputEmitterRef<TabCommand> = output<TabCommand>();

  protected readonly commands: typeof TabCommand = TabCommand;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly form: FormGroup<AddressFormControls>;
  private readonly isEditing: WritableSignal<boolean> = signal<boolean>(false);

  public constructor(formBuilder: NonNullableFormBuilder) {
    this.form = formBuilder.group<AddressFormControls>({ address: formBuilder.control<string>('') });
    // The form control lives outside the signal graph, so the page's address is copied into it.
    effect((): void => {
      const url: string = this.tab()?.url ?? '';
      if (!this.isEditing()) {
        this.form.controls.address.setValue(url);
      }
    });
  }

  protected startEditing(): void {
    this.isEditing.set(true);
  }

  protected stopEditing(): void {
    this.isEditing.set(false);
    this.form.controls.address.setValue(this.tab()?.url ?? '');
  }

  protected submit(): void {
    const address: string = this.form.controls.address.value.trim();
    if (address !== '') {
      this.navigate.emit(address);
    }
    this.isEditing.set(false);
  }
}
