import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  type ElementRef,
  forwardRef,
  input,
  type InputSignal,
  model,
  type ModelSignal,
  type Signal,
  signal,
  viewChild,
  type WritableSignal,
} from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { Chip } from '@pebble/components/chip/chip';
import { nextId } from '@pebble/core/next-id';
import { Intent } from '@pebble/core/intent';
import { ValueControl } from '@pebble/core/value-control';
import { formatAddressList } from '@shared/mail/format-address-list';
import { isEmailAddress } from '@shared/mail/is-email-address';
import type { MailAddress } from '@shared/mail/mail-address';
import { parseAddressList } from '@shared/mail/parse-address-list';

import type { AddressBook } from '../../services/address-book';

/** Waits this long after the last key before asking for suggestions. */
const suggestDelayMilliseconds: number = 120;

/**
 * A To, Cc or Bcc field: each address typed becomes a chip that can be removed, one that isn't an
 * address is marked, and people the user has written to or heard from are suggested as they type
 * (↑ and ↓ to choose, Enter or Tab to take one). Its value is the addresses as they would be typed,
 * separated by commas, so the compose window reads it as before.
 */
@Component({
  selector: 'app-address-field',
  imports: [Chip],
  templateUrl: './address-field.html',
  styleUrl: './address-field.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef((): typeof AddressField => AddressField), multi: true },
  ],
})
export class AddressField extends ValueControl<string> {
  public readonly value: ModelSignal<string> = model<string>('');
  public readonly label: InputSignal<string> = input.required<string>();
  public readonly placeholder: InputSignal<string> = input<string>('');
  public readonly error: InputSignal<string | undefined> = input<string | undefined>(undefined);
  public readonly book: InputSignal<AddressBook | undefined> = input<AddressBook | undefined>(undefined);

  protected readonly emptyValue: string = '';
  protected readonly inputId: string = nextId('address-field');
  protected readonly listId: string = `${this.inputId}-suggestions`;
  protected readonly errorId: string = `${this.inputId}-error`;
  protected readonly danger: Intent = Intent.Danger;
  protected readonly neutral: Intent = Intent.Neutral;
  protected readonly chips: WritableSignal<ReadonlyArray<MailAddress>> = signal<ReadonlyArray<MailAddress>>([]);
  protected readonly text: WritableSignal<string> = signal<string>('');
  protected readonly suggestions: WritableSignal<ReadonlyArray<MailAddress>> = signal<ReadonlyArray<MailAddress>>([]);
  protected readonly active: WritableSignal<number> = signal<number>(-1);
  protected readonly activeId: Signal<string | null> = computed<string | null>((): string | null =>
    this.active() < 0 ? null : `${this.listId}-${String(this.active())}`,
  );

  private readonly field: Signal<ElementRef<HTMLInputElement> | undefined> =
    viewChild<ElementRef<HTMLInputElement>>('field');
  private timer: ReturnType<typeof setTimeout> | undefined = undefined;
  private asked: number = 0;

  public constructor(destroyRef: DestroyRef) {
    super();
    destroyRef.onDestroy((): void => {
      clearTimeout(this.timer);
    });
  }

  public override writeValue(value: string | null | undefined): void {
    super.writeValue(value);
    this.chips.set(parseAddressList(value ?? ''));
    this.text.set('');
  }

  protected isValid(address: MailAddress): boolean {
    return isEmailAddress(address.address);
  }

  protected labelOf(address: MailAddress): string {
    return address.name === '' ? address.address : `${address.name} <${address.address}>`;
  }

  protected onInput(event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      return;
    }
    const typed: string = event.target.value;
    // A comma or semicolon ends an address: what is before it becomes chips.
    const last: number = Math.max(typed.lastIndexOf(','), typed.lastIndexOf(';'));
    if (last >= 0) {
      this.chips.set([...this.chips(), ...parseAddressList(typed.slice(0, last))]);
      event.target.value = typed.slice(last + 1).trimStart();
    }
    this.text.set(event.target.value);
    this.publish();
    this.askSoon(event.target.value);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const count: number = this.suggestions().length;
    switch (event.key) {
      case 'ArrowDown':
        if (count > 0) {
          event.preventDefault();
          this.active.set((this.active() + 1) % count);
        }
        return;
      case 'ArrowUp':
        if (count > 0) {
          event.preventDefault();
          this.active.set((this.active() - 1 + count) % count);
        }
        return;
      case 'Enter':
      case 'Tab': {
        const chosen: MailAddress | undefined = this.suggestions()[this.active()];
        if (chosen !== undefined) {
          event.preventDefault();
          this.pick(chosen, event.target);
        } else if (event.key === 'Enter' && this.text().trim() !== '') {
          // Enter ends the address typed, rather than sending the message.
          event.preventDefault();
          this.commit(event.target);
        }
        return;
      }
      case 'Escape':
        if (count > 0) {
          event.stopPropagation();
          this.close();
        }
        return;
      case 'Backspace':
        if (this.text() === '' && this.chips().length > 0) {
          this.chips.set(this.chips().slice(0, -1));
          this.publish();
        }
        return;
    }
  }

  protected onBlur(event: FocusEvent): void {
    this.commit(event.target);
    this.close();
    this.markTouched();
  }

  protected choose(address: MailAddress, event: MouseEvent): void {
    // Chosen on mousedown, before the field loses focus and commits what was typed.
    event.preventDefault();
    this.pick(address, this.field()?.nativeElement);
  }

  protected remove(index: number): void {
    this.chips.set(this.chips().filter((_address: MailAddress, at: number): boolean => at !== index));
    this.publish();
  }

  private pick(address: MailAddress, target: EventTarget | null | undefined): void {
    this.chips.set([...this.chips(), address]);
    this.clearText(target);
    this.close();
    this.publish();
  }

  private commit(target: EventTarget | null): void {
    const typed: ReadonlyArray<MailAddress> = parseAddressList(this.text());
    if (typed.length === 0) {
      return;
    }
    this.chips.set([...this.chips(), ...typed]);
    this.clearText(target);
    this.publish();
  }

  private clearText(target: EventTarget | null | undefined): void {
    if (target instanceof HTMLInputElement) {
      target.value = '';
    }
    this.text.set('');
  }

  private publish(): void {
    this.update(formatAddressList([...this.chips(), ...parseAddressList(this.text())]));
  }

  private close(): void {
    clearTimeout(this.timer);
    this.asked++;
    this.suggestions.set([]);
    this.active.set(-1);
  }

  private askSoon(query: string): void {
    clearTimeout(this.timer);
    const book: AddressBook | undefined = this.book();
    if (book === undefined || query.trim().length < 1) {
      this.close();
      return;
    }
    const ask: number = ++this.asked;
    this.timer = setTimeout((): void => {
      void this.ask(book, query, ask);
    }, suggestDelayMilliseconds);
  }

  // Only the latest question's answer is shown, however the answers arrive.
  private async ask(book: AddressBook, query: string, ask: number): Promise<void> {
    const found: ReadonlyArray<MailAddress> = await book.suggestAddresses(query);
    if (ask !== this.asked) {
      return;
    }
    const taken: ReadonlySet<string> = new Set<string>(
      this.chips().map((address: MailAddress): string => address.address.toLowerCase()),
    );
    this.suggestions.set(found.filter((address: MailAddress): boolean => !taken.has(address.address.toLowerCase())));
    this.active.set(this.suggestions().length > 0 ? 0 : -1);
  }
}
