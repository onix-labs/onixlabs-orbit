import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, Inject, signal, type WritableSignal } from '@angular/core';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Checkbox } from '@pebble/components/checkbox/checkbox';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';
import { Notice } from '@pebble/components/notice/notice';
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';
import { TextField } from '@pebble/components/text-field/text-field';
import { TextFieldType } from '@pebble/components/text-field/text-field-type';
import { Intent } from '@pebble/core/intent';
import type { CalendarSettings } from '@shared/calendar/models/calendar-settings';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import { CalendarViewKind } from '@shared/calendar/models/calendar-view-kind';
import { isCalendarId } from '@shared/calendar/models/is-calendar-id';
import { TimeGridDensity } from '@shared/calendar/models/time-grid-density';
import { systemTimeZone } from '@shared/calendar/time/system-time-zone';
import { Weekday } from '@shared/calendar/time/weekday';

import { reminderOptions } from '../event-dialog/reminder-options';
import { enumMemberOf } from '../../enum-member-of';
import { timeZoneOptions } from '../../layout/time-zone-options';
import { viewOptions } from '../calendar-toolbar/view-options';
import type { SettingsDialogData } from './settings-dialog-data';
import type { SettingsFormControls } from './settings-form-controls';

const dayControls: ReadonlyArray<readonly [Weekday, keyof SettingsFormControls]> = [
  [Weekday.Monday, 'monday'],
  [Weekday.Tuesday, 'tuesday'],
  [Weekday.Wednesday, 'wednesday'],
  [Weekday.Thursday, 'thursday'],
  [Weekday.Friday, 'friday'],
  [Weekday.Saturday, 'saturday'],
  [Weekday.Sunday, 'sunday'],
];

function clock(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

function minutesOf(text: string): number | undefined {
  const match: RegExpExecArray | null = /^(\d{1,2}):(\d{2})$/.exec(text);
  return match === null ? undefined : Number(match[1]) * 60 + Number(match[2]);
}

/**
 * The calendar's settings: when weeks start, working days and hours, where new events go, the
 * time zone and a second one, the default reminder, the view the calendar opens on, whether weeks
 * are numbered, and how tall an hour is and where the day opens in the day and week views.
 */
@Component({
  selector: 'app-settings-dialog',
  imports: [ReactiveFormsModule, Button, Checkbox, DialogShell, Notice, Select, TextField],
  templateUrl: './settings-dialog.html',
  styleUrl: './settings-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsDialog {
  protected readonly form: FormGroup<SettingsFormControls>;
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly timeType: TextFieldType = TextFieldType.Time;
  protected readonly info: Intent = Intent.Info;
  protected readonly warning: Intent = Intent.Warning;
  protected readonly weekStarts: ReadonlyArray<SelectOption> = [
    { value: Weekday.Monday, label: 'Monday' },
    { value: Weekday.Sunday, label: 'Sunday' },
    { value: Weekday.Saturday, label: 'Saturday' },
  ];
  protected readonly zones: ReadonlyArray<SelectOption>;
  protected readonly secondZones: ReadonlyArray<SelectOption>;
  protected readonly densities: ReadonlyArray<SelectOption> = [
    { value: TimeGridDensity.Compact, label: 'Compact' },
    { value: TimeGridDensity.Comfortable, label: 'Comfortable' },
    { value: TimeGridDensity.Spacious, label: 'Spacious' },
  ];
  protected readonly startHours: ReadonlyArray<SelectOption> = [
    { value: '', label: 'Start of working hours' },
    ...Array.from({ length: 24 }, (_value: unknown, hour: number): SelectOption => ({
      value: String(hour),
      label: clock(hour * 60),
    })),
  ];
  protected readonly reminders: ReadonlyArray<SelectOption> = reminderOptions;
  protected readonly views: ReadonlyArray<SelectOption> = viewOptions;
  protected readonly calendarOptions: ReadonlyArray<SelectOption>;
  protected readonly accountsMessage: string;
  protected readonly error: WritableSignal<string | undefined> = signal<string | undefined>(undefined);

  public constructor(
    formBuilder: NonNullableFormBuilder,
    private readonly dialogRef: DialogRef<CalendarSettings>,
    @Inject(DIALOG_DATA) private readonly data: SettingsDialogData,
  ) {
    const { settings } = data;
    this.zones = [{ value: '', label: `Follow this computer (${systemTimeZone()})` }, ...timeZoneOptions()];
    this.secondZones = [{ value: '', label: 'None' }, ...timeZoneOptions()];
    this.calendarOptions = [
      { value: '', label: "Orbit's own calendar" },
      ...data.calendars
        .filter(
          (calendar: CalendarSummary): boolean =>
            !calendar.isReadOnly && calendar.source !== CalendarSourceKind.Subscribed,
        )
        .map((calendar: CalendarSummary): SelectOption => ({
          value: calendar.id,
          label: calendar.accountLabel === '' ? calendar.name : `${calendar.name} · ${calendar.accountLabel}`,
        })),
    ];
    this.accountsMessage =
      data.status?.accountsAvailable === false
        ? 'Microsoft, Google and iCloud calendars appear here once you connect those accounts in Settings › Accounts.'
        : data.status?.connectedAccounts === 0
          ? 'Connect a Microsoft, Google or iCloud account in Settings › Accounts to see its calendars here.'
          : '';
    const has: (day: Weekday) => boolean = (day: Weekday): boolean => settings.workingDays.includes(day);
    this.form = formBuilder.group<SettingsFormControls>({
      weekStart: formBuilder.control<string>(settings.weekStart),
      monday: formBuilder.control<boolean>(has(Weekday.Monday)),
      tuesday: formBuilder.control<boolean>(has(Weekday.Tuesday)),
      wednesday: formBuilder.control<boolean>(has(Weekday.Wednesday)),
      thursday: formBuilder.control<boolean>(has(Weekday.Thursday)),
      friday: formBuilder.control<boolean>(has(Weekday.Friday)),
      saturday: formBuilder.control<boolean>(has(Weekday.Saturday)),
      sunday: formBuilder.control<boolean>(has(Weekday.Sunday)),
      workStart: formBuilder.control<string>(clock(settings.workingHoursStart)),
      workEnd: formBuilder.control<string>(clock(settings.workingHoursEnd)),
      defaultCalendarId: formBuilder.control<string>(settings.defaultCalendarId ?? ''),
      timeZone: formBuilder.control<string>(settings.timeZone),
      reminder: formBuilder.control<string>(
        settings.defaultReminderMinutes === undefined ? '' : String(settings.defaultReminderMinutes),
      ),
      defaultView: formBuilder.control<string>(settings.defaultView),
      showWeekNumbers: formBuilder.control<boolean>(settings.showWeekNumbers),
      secondTimeZone: formBuilder.control<string>(settings.secondTimeZone),
      density: formBuilder.control<string>(settings.density),
      startHour: formBuilder.control<string>(settings.startHour === undefined ? '' : String(settings.startHour)),
    });
  }

  protected cancel(): void {
    this.dialogRef.close();
  }

  protected save(): void {
    const value: ReturnType<FormGroup<SettingsFormControls>['getRawValue']> = this.form.getRawValue();
    const start: number | undefined = minutesOf(value.workStart);
    const end: number | undefined = minutesOf(value.workEnd);
    if (start === undefined || end === undefined || end <= start) {
      this.error.set('Working hours must end after they start.');
      return;
    }
    const weekStart: Weekday = enumMemberOf(Object.values(Weekday), value.weekStart) ?? Weekday.Monday;
    const view: CalendarViewKind =
      enumMemberOf(Object.values(CalendarViewKind), value.defaultView) ?? CalendarViewKind.Week;
    const calendarId: string = value.defaultCalendarId;
    this.dialogRef.close({
      weekStart,
      workingDays: dayControls
        .filter(([, control]: readonly [Weekday, keyof SettingsFormControls]): boolean => value[control] === true)
        .map(([day]: readonly [Weekday, keyof SettingsFormControls]): Weekday => day),
      workingHoursStart: start,
      workingHoursEnd: end,
      defaultCalendarId: isCalendarId(calendarId) ? calendarId : undefined,
      timeZone: value.timeZone,
      defaultReminderMinutes: value.reminder === '' ? undefined : Number(value.reminder),
      defaultView: view,
      // Switched in the calendar list, not here; kept as it is.
      showTodos: this.data.settings.showTodos,
      showWeekNumbers: value.showWeekNumbers,
      secondTimeZone: value.secondTimeZone,
      density: enumMemberOf(Object.values(TimeGridDensity), value.density) ?? TimeGridDensity.Comfortable,
      startHour: value.startHour === '' ? undefined : Number(value.startHour),
    });
  }
}
