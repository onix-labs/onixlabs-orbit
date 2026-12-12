import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  input,
  type InputSignal,
  model,
  type ModelSignal,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Chip } from '@pebble/components/chip/chip';
import { TextField } from '@pebble/components/text-field/text-field';
import { nextId } from '@pebble/core/next-id';
import type { AttendeeDraft } from '@shared/calendar/models/attendee-draft';
import type { CalendarPerson } from '@shared/calendar/models/calendar-person';
import { isEmailAddress } from '@shared/mail/is-email-address';
import type { MailAddress } from '@shared/mail/mail-address';
import { parseAddressList } from '@shared/mail/parse-address-list';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import type { AttendeeRow } from './attendee-row';

/** Waits this long after the last key before asking for suggestions. */
const suggestDelayMilliseconds: number = 120;

/**
 * The people on an event: each with their name, whether they are needed or optional, and their
 * answer. People are added by typing a name or address, as `Name <address>`, or by choosing one of
 * the people Mail knows, suggested as the user types (↑ and ↓ to choose, Enter or Tab to take one).
 */
@Component({
  selector: 'app-attendee-picker',
  imports: [ReactiveFormsModule, Button, Chip, TextField],
  templateUrl: './attendee-picker.html',
  styleUrl: './attendee-picker.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AttendeePicker {
  public readonly attendees: ModelSignal<ReadonlyArray<AttendeeDraft>> = model.required<ReadonlyArray<AttendeeDraft>>();
  /** Each person's answer, by address, as shown beside them. */
  public readonly statuses: InputSignal<ReadonlyMap<string, string>> = input<ReadonlyMap<string, string>>(
    new Map<string, string>(),
  );
  public readonly isEditable: InputSignal<boolean> = input<boolean>(true);

  protected readonly field: FormControl<string> = new FormControl<string>('', { nonNullable: true });
  protected readonly listId: string = nextId('attendee-suggestions');
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly suggestions: WritableSignal<ReadonlyArray<CalendarPerson>> = signal<ReadonlyArray<CalendarPerson>>(
    [],
  );
  protected readonly active: WritableSignal<number> = signal<number>(-1);
  protected readonly error: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly rows: Signal<ReadonlyArray<AttendeeRow>> = computed<ReadonlyArray<AttendeeRow>>(
    (): ReadonlyArray<AttendeeRow> =>
      this.attendees().map((attendee: AttendeeDraft): AttendeeRow => ({
        attendee,
        label: attendee.name === '' ? attendee.email : `${attendee.name} <${attendee.email}>`,
        status: this.statuses().get(attendee.email) ?? '',
      })),
  );

  private timer: ReturnType<typeof setTimeout> | undefined = undefined;
  private asked: number = 0;

  public constructor(
    private readonly bridge: OrbitBridge,
    destroyRef: DestroyRef,
  ) {
    this.field.valueChanges.pipe(takeUntilDestroyed()).subscribe((typed: string): void => {
      this.error.set(undefined);
      this.askSoon(typed);
    });
    destroyRef.onDestroy((): void => {
      clearTimeout(this.timer);
    });
  }

  /**
   * Adds the people typed but not yet added, as Save does before it saves.
   * @returns Returns `false` when what was typed is not an address, which the field then says.
   */
  public commit(): boolean {
    const typed: string = this.field.value.trim();
    if (typed === '') {
      return true;
    }
    const people: ReadonlyArray<MailAddress> = parseAddressList(typed);
    if (people.length === 0 || people.some((person: MailAddress): boolean => !isEmailAddress(person.address))) {
      this.error.set('That is not an email address.');
      return false;
    }
    this.add(people.map((person: MailAddress): CalendarPerson => ({ email: person.address, name: person.name })));
    return true;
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
        const chosen: CalendarPerson | undefined = this.suggestions()[this.active()];
        if (chosen !== undefined) {
          event.preventDefault();
          this.add([chosen]);
        } else if (event.key === 'Enter') {
          // Enter adds the person typed, rather than saving the event.
          event.preventDefault();
          this.commit();
        }
        return;
      }
      case 'Escape':
        if (count > 0) {
          event.stopPropagation();
          this.close();
        }
        return;
    }
  }

  protected choose(person: CalendarPerson, event: MouseEvent): void {
    // Chosen on mousedown, before the field loses focus.
    event.preventDefault();
    this.add([person]);
  }

  protected toggleOptional(email: string): void {
    this.attendees.update((list: ReadonlyArray<AttendeeDraft>): ReadonlyArray<AttendeeDraft> =>
      list.map((attendee: AttendeeDraft): AttendeeDraft =>
        attendee.email === email ? { ...attendee, isOptional: !attendee.isOptional } : attendee,
      ),
    );
  }

  protected remove(email: string): void {
    this.attendees.update((list: ReadonlyArray<AttendeeDraft>): ReadonlyArray<AttendeeDraft> =>
      list.filter((attendee: AttendeeDraft): boolean => attendee.email !== email),
    );
  }

  private add(people: ReadonlyArray<CalendarPerson>): void {
    const taken: Set<string> = new Set<string>(
      this.attendees().map((attendee: AttendeeDraft): string => attendee.email),
    );
    const added: Array<AttendeeDraft> = [];
    for (const person of people) {
      const email: string = person.email.trim().toLowerCase();
      if (!taken.has(email)) {
        taken.add(email);
        added.push({ email, name: person.name.trim(), isOptional: false });
      }
    }
    this.attendees.update((list: ReadonlyArray<AttendeeDraft>): ReadonlyArray<AttendeeDraft> => [...list, ...added]);
    this.field.setValue('', { emitEvent: false });
    this.error.set(undefined);
    this.close();
  }

  private close(): void {
    clearTimeout(this.timer);
    this.asked++;
    this.suggestions.set([]);
    this.active.set(-1);
  }

  private askSoon(query: string): void {
    clearTimeout(this.timer);
    if (query.trim() === '' || query.includes('<')) {
      this.close();
      return;
    }
    const ask: number = ++this.asked;
    this.timer = setTimeout((): void => {
      void this.ask(query.trim(), ask);
    }, suggestDelayMilliseconds);
  }

  // Only the latest question's answer is shown, however the answers arrive.
  private async ask(query: string, ask: number): Promise<void> {
    let found: ReadonlyArray<CalendarPerson>;
    try {
      found = await this.bridge.calendar.suggestPeople({ query });
    } catch {
      // Suggestions are a help, not a need: without them the address is simply typed.
      found = [];
    }
    if (ask !== this.asked) {
      return;
    }
    const taken: ReadonlySet<string> = new Set<string>(
      this.attendees().map((attendee: AttendeeDraft): string => attendee.email),
    );
    this.suggestions.set(found.filter((person: CalendarPerson): boolean => !taken.has(person.email)));
    this.active.set(this.suggestions().length > 0 ? 0 : -1);
  }
}
