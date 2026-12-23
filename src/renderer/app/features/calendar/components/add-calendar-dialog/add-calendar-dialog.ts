import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  Inject,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';
import { Notice } from '@pebble/components/notice/notice';
import { SegmentedControl } from '@pebble/components/segmented-control/segmented-control';
import type { SegmentedOption } from '@pebble/components/segmented-control/segmented-option';
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';
import { TextField } from '@pebble/components/text-field/text-field';
import { TextFieldType } from '@pebble/components/text-field/text-field-type';
import { Intent } from '@pebble/core/intent';
import type { Birthday } from '@shared/calendar/birthdays/birthday';
import { readBirthdays } from '@shared/calendar/birthdays/read-birthdays';
import { writeBirthdaysCalendar } from '@shared/calendar/birthdays/write-birthdays-calendar';
import { CalendarColor } from '@shared/calendar/models/calendar-color';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import { isCalendarId } from '@shared/calendar/models/is-calendar-id';

import { calendarColorClass } from '../../calendar-color-class';
import { enumMemberOf } from '../../enum-member-of';
import type { AddCalendarControls } from './add-calendar-controls';
import type { AddCalendarData } from './add-calendar-data';
import { AddCalendarMode } from './add-calendar-mode';
import type { AddCalendarResult } from './add-calendar-result';
import type { ColorOption } from './color-option';
import type { HolidayCalendar } from './holiday-calendar';
import { holidayCalendarForLocale } from './holiday-calendar-for-locale';
import { holidayCalendars } from './holiday-calendars';

const maximumFile: number = 10_000_000;
/** A contacts file holds everyone's photos, so it can be far larger than a calendar. */
const maximumContactsFile: number = 200_000_000;

/**
 * Adds a calendar: a new one of Orbit's own, a country's public holidays picked from a list, the
 * birthdays in a contacts file, a subscription to a published calendar, or the events of an .ics
 * file.
 */
@Component({
  selector: 'app-add-calendar-dialog',
  imports: [ReactiveFormsModule, Button, DialogShell, Notice, SegmentedControl, Select, TextField],
  templateUrl: './add-calendar-dialog.html',
  styleUrl: './add-calendar-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddCalendarDialog {
  protected readonly modes: ReadonlyArray<SegmentedOption> = [
    { value: AddCalendarMode.Create, label: 'New calendar' },
    { value: AddCalendarMode.Holidays, label: 'Holidays' },
    { value: AddCalendarMode.Birthdays, label: 'Birthdays' },
    { value: AddCalendarMode.Subscribe, label: 'Subscribe' },
    { value: AddCalendarMode.Import, label: 'Import .ics' },
  ];
  protected readonly modeKinds: typeof AddCalendarMode = AddCalendarMode;
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly urlType: TextFieldType = TextFieldType.Url;
  protected readonly warning: Intent = Intent.Warning;
  protected readonly colors: ReadonlyArray<ColorOption> = Object.values(CalendarColor).map(
    (color: CalendarColor): ColorOption => ({
      color,
      label: color.charAt(0).toUpperCase() + color.slice(1),
      className: calendarColorClass('swatch', color),
    }),
  );
  protected readonly targets: ReadonlyArray<SelectOption>;
  protected readonly holidays: ReadonlyArray<SelectOption> = holidayCalendars.map(
    (calendar: HolidayCalendar): SelectOption => ({ value: calendar.key, label: calendar.name }),
  );
  protected readonly form: FormGroup<AddCalendarControls>;
  protected readonly mode: WritableSignal<AddCalendarMode> = signal<AddCalendarMode>(AddCalendarMode.Create);
  protected readonly fileName: WritableSignal<string> = signal<string>('');
  protected readonly birthdays: WritableSignal<ReadonlyArray<Birthday>> = signal<ReadonlyArray<Birthday>>([]);
  protected readonly contactsName: WritableSignal<string> = signal<string>('');
  protected readonly error: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly color: Signal<string>;
  protected readonly actionLabel: Signal<string> = computed<string>((): string => {
    switch (this.mode()) {
      case AddCalendarMode.Create:
      case AddCalendarMode.Birthdays:
        return 'Add';
      case AddCalendarMode.Holidays:
      case AddCalendarMode.Subscribe:
        return 'Subscribe';
      case AddCalendarMode.Import:
        return 'Import';
    }
  });

  private fileText: string = '';

  public constructor(
    formBuilder: NonNullableFormBuilder,
    private readonly dialogRef: DialogRef<AddCalendarResult>,
    @Inject(DIALOG_DATA) data: AddCalendarData,
    @Inject(DOCUMENT) document: Document,
  ) {
    const writable: ReadonlyArray<CalendarSummary> = data.calendars.filter(
      (calendar: CalendarSummary): boolean => !calendar.isReadOnly && calendar.source !== CalendarSourceKind.Subscribed,
    );
    this.targets = writable.map((calendar: CalendarSummary): SelectOption => ({
      value: calendar.id,
      label: calendar.accountLabel === '' ? calendar.name : `${calendar.name} · ${calendar.accountLabel}`,
    }));
    this.form = formBuilder.group<AddCalendarControls>({
      name: formBuilder.control<string>(''),
      color: formBuilder.control<string>(CalendarColor.Violet),
      url: formBuilder.control<string>(''),
      calendarId: formBuilder.control<string>(writable[0]?.id ?? ''),
      holiday: formBuilder.control<string>(
        holidayCalendarForLocale(holidayCalendars, document.defaultView?.navigator.language ?? '')?.key ?? '',
      ),
    });
    this.color = toSignal(this.form.controls.color.valueChanges, { initialValue: this.form.controls.color.value });
  }

  protected chooseMode(value: string): void {
    const mode: AddCalendarMode | undefined = enumMemberOf(Object.values(AddCalendarMode), value);
    if (mode !== undefined) {
      this.mode.set(mode);
      this.error.set(undefined);
    }
  }

  protected chooseColor(color: CalendarColor): void {
    this.form.controls.color.setValue(color);
  }

  protected async readFile(event: Event): Promise<void> {
    const file: File | undefined = event.target instanceof HTMLInputElement ? event.target.files?.[0] : undefined;
    if (file === undefined) {
      return;
    }
    if (file.size > maximumFile) {
      this.error.set('That file is too large to import.');
      return;
    }
    this.fileText = await file.text();
    this.fileName.set(file.name);
    this.error.set(undefined);
  }

  protected async readContacts(event: Event): Promise<void> {
    const file: File | undefined = event.target instanceof HTMLInputElement ? event.target.files?.[0] : undefined;
    if (file === undefined) {
      return;
    }
    this.birthdays.set([]);
    this.contactsName.set(file.name);
    if (file.size > maximumContactsFile) {
      this.error.set('That file is too large to read.');
      return;
    }
    const birthdays: ReadonlyArray<Birthday> = readBirthdays(await file.text());
    this.birthdays.set(birthdays);
    this.error.set(birthdays.length === 0 ? 'No one in that file has a birthday.' : undefined);
  }

  protected cancel(): void {
    this.dialogRef.close();
  }

  protected submit(): void {
    const value: ReturnType<FormGroup<AddCalendarControls>['getRawValue']> = this.form.getRawValue();
    const color: CalendarColor = enumMemberOf(Object.values(CalendarColor), value.color) ?? CalendarColor.Violet;
    const mode: AddCalendarMode = this.mode();
    if (mode === AddCalendarMode.Create && value.name.trim() === '') {
      this.error.set('Give the calendar a name.');
      return;
    }
    if (mode === AddCalendarMode.Holidays) {
      const holiday: HolidayCalendar | undefined = holidayCalendars.find(
        (calendar: HolidayCalendar): boolean => calendar.key === value.holiday,
      );
      if (holiday === undefined) {
        this.error.set('Choose a country.');
        return;
      }
      this.dialogRef.close({
        mode: AddCalendarMode.Subscribe,
        name: `${holiday.name} holidays`,
        color,
        url: holiday.url,
        calendarId: undefined,
        text: '',
      });
      return;
    }
    if (mode === AddCalendarMode.Birthdays) {
      if (this.birthdays().length === 0) {
        this.error.set('Choose a contacts file with birthdays in it.');
        return;
      }
      this.dialogRef.close({
        mode,
        name: 'Birthdays',
        color,
        url: '',
        calendarId: undefined,
        text: writeBirthdaysCalendar(this.birthdays()),
      });
      return;
    }
    if (mode === AddCalendarMode.Subscribe && !/^(https|webcals?):\/\/\S+$/i.test(value.url.trim())) {
      this.error.set('Paste a webcal:// or https:// address.');
      return;
    }
    if (mode === AddCalendarMode.Import && (this.fileText === '' || !isCalendarId(value.calendarId))) {
      this.error.set('Choose an .ics file and a calendar to put its events in.');
      return;
    }
    this.dialogRef.close({
      mode,
      name: value.name.trim(),
      color,
      url: value.url.trim(),
      calendarId: isCalendarId(value.calendarId) ? value.calendarId : undefined,
      text: this.fileText,
    });
  }
}
