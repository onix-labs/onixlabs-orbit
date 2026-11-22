import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, Inject, signal, type WritableSignal } from '@angular/core';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';
import { Notice } from '@pebble/components/notice/notice';
import { TextField } from '@pebble/components/text-field/text-field';
import { Intent } from '@pebble/core/intent';
import { CalendarColor } from '@shared/calendar/models/calendar-color';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';

import { calendarColorClass } from '../../calendar-color-class';
import type { ColorOption } from '../add-calendar-dialog/color-option';
import type { EditCalendarControls } from './edit-calendar-controls';
import type { EditCalendarResult } from './edit-calendar-result';

/**
 * Renames a calendar and changes its colour. For an account's calendar both are Orbit's own: the
 * account keeps its name and colour.
 */
@Component({
  selector: 'app-edit-calendar-dialog',
  imports: [ReactiveFormsModule, Button, DialogShell, Notice, TextField],
  templateUrl: './edit-calendar-dialog.html',
  styleUrl: './edit-calendar-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditCalendarDialog {
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly warning: Intent = Intent.Warning;
  protected readonly colors: ReadonlyArray<ColorOption> = Object.values(CalendarColor).map(
    (color: CalendarColor): ColorOption => ({
      color,
      label: color.charAt(0).toUpperCase() + color.slice(1),
      className: calendarColorClass('swatch', color),
    }),
  );
  protected readonly form: FormGroup<EditCalendarControls>;
  protected readonly color: WritableSignal<CalendarColor>;
  protected readonly error: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly isAccountCalendar: boolean;

  public constructor(
    formBuilder: NonNullableFormBuilder,
    private readonly dialogRef: DialogRef<EditCalendarResult>,
    @Inject(DIALOG_DATA) calendar: CalendarSummary,
  ) {
    this.form = formBuilder.group<EditCalendarControls>({ name: formBuilder.control<string>(calendar.name) });
    this.color = signal<CalendarColor>(calendar.color);
    this.isAccountCalendar =
      calendar.source !== CalendarSourceKind.Local && calendar.source !== CalendarSourceKind.Subscribed;
  }

  protected chooseColor(color: CalendarColor): void {
    this.color.set(color);
  }

  protected cancel(): void {
    this.dialogRef.close();
  }

  protected submit(): void {
    const name: string = this.form.controls.name.value.trim();
    if (name === '') {
      this.error.set('Give the calendar a name.');
      return;
    }
    this.dialogRef.close({ name: name.slice(0, 200), color: this.color() });
  }
}
