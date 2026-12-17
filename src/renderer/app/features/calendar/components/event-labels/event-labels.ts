import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  type InputSignal,
  model,
  type ModelSignal,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Chip } from '@pebble/components/chip/chip';
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';
import { TextField } from '@pebble/components/text-field/text-field';
import { CalendarColor } from '@shared/calendar/models/calendar-color';
import type { EventCategory } from '@shared/calendar/models/event-category';

import { enumMemberOf } from '../../enum-member-of';

/** The most categories an event keeps. */
const mostCategories: number = 50;

/**
 * The event dialog's categories (the user's own labels, as Outlook and iCalendar keep them) and
 * the event's own colour. Each part shows only where the chosen calendar keeps it.
 */
@Component({
  selector: 'app-event-labels',
  imports: [Button, Chip, Select, TextField],
  templateUrl: './event-labels.html',
  styleUrl: './event-labels.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EventLabels {
  public readonly categories: ModelSignal<ReadonlyArray<string>> = model<ReadonlyArray<string>>([]);
  /** The event's own colour; `undefined` for its calendar's. */
  public readonly color: ModelSignal<CalendarColor | undefined> = model<CalendarColor | undefined>(undefined);
  /** Whether the chosen calendar keeps categories. */
  public readonly showsCategories: InputSignal<boolean> = input<boolean>(true);
  /** The colours the chosen calendar keeps; none hides the choice. */
  public readonly colors: InputSignal<ReadonlyArray<CalendarColor>> = input<ReadonlyArray<CalendarColor>>([]);
  public readonly disabled: InputSignal<boolean> = input<boolean>(false);
  /** The categories the calendar's account keeps (Outlook's list), with their colours, to offer. */
  public readonly known: InputSignal<ReadonlyArray<EventCategory>> = input<ReadonlyArray<EventCategory>>([]);
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  /** The category being typed. */
  protected readonly typed: WritableSignal<string> = signal<string>('');
  protected readonly colorOptions: Signal<ReadonlyArray<SelectOption>> = computed<ReadonlyArray<SelectOption>>(
    (): ReadonlyArray<SelectOption> => {
      const shown: ReadonlyArray<CalendarColor> = this.colors();
      const current: CalendarColor | undefined = this.color();
      // A colour from elsewhere the calendar can't be given here still shows as it is.
      const all: ReadonlyArray<CalendarColor> =
        current === undefined || shown.includes(current) ? shown : [...shown, current];
      return [
        { value: '', label: 'Calendar’s colour' },
        ...all.map((color: CalendarColor): SelectOption => ({ value: color, label: labelOf(color) })),
      ];
    },
  );
  protected readonly colorValue: Signal<string> = computed<string>((): string => this.color() ?? '');
  /** The event's categories, each with its colour from the account's list where it has one. */
  protected readonly chosen: Signal<ReadonlyArray<EventCategory>> = computed<ReadonlyArray<EventCategory>>(
    (): ReadonlyArray<EventCategory> => {
      const known: ReadonlyArray<EventCategory> = this.known();
      return this.categories().map((name: string): EventCategory => {
        const lower: string = name.toLowerCase();
        const color: string | undefined = known.find(
          (category: EventCategory): boolean => category.name.toLowerCase() === lower,
        )?.color;
        return { name, color };
      });
    },
  );
  /** The account's categories the event doesn't have yet. */
  protected readonly offered: Signal<ReadonlyArray<EventCategory>> = computed<ReadonlyArray<EventCategory>>(
    (): ReadonlyArray<EventCategory> => {
      const taken: ReadonlySet<string> = new Set<string>(
        this.categories().map((name: string): string => name.toLowerCase()),
      );
      return this.known().filter((category: EventCategory): boolean => !taken.has(category.name.toLowerCase()));
    },
  );

  protected chooseColor(value: string): void {
    this.color.set(enumMemberOf(Object.values(CalendarColor), value));
  }

  /** Adds what was typed; a comma adds several at once. */
  protected add(): void {
    const known: ReadonlyArray<string> = this.categories();
    const lower: Set<string> = new Set<string>(known.map((name: string): string => name.toLowerCase()));
    const added: Array<string> = [];
    for (const part of this.typed().split(',')) {
      const name: string = part.trim().slice(0, 255);
      if (name !== '' && !lower.has(name.toLowerCase())) {
        lower.add(name.toLowerCase());
        added.push(name);
      }
    }
    this.categories.set([...known, ...added].slice(0, mostCategories));
    this.typed.set('');
  }

  /** Adds one of the account's categories, named as the account names it. */
  protected pick(name: string): void {
    const known: ReadonlyArray<string> = this.categories();
    if (!known.some((each: string): boolean => each.toLowerCase() === name.toLowerCase())) {
      this.categories.set([...known, name].slice(0, mostCategories));
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    // Enter adds the category rather than saving the whole event.
    if (event.key === 'Enter') {
      event.preventDefault();
      this.add();
    }
  }

  protected remove(name: string): void {
    this.categories.set(this.categories().filter((each: string): boolean => each !== name));
  }
}

function labelOf(color: CalendarColor): string {
  return `${color.slice(0, 1).toUpperCase()}${color.slice(1)}`;
}
