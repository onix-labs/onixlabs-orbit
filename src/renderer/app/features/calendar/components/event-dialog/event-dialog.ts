import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  Inject,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Badge } from '@pebble/components/badge/badge';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Checkbox } from '@pebble/components/checkbox/checkbox';
import { Chip } from '@pebble/components/chip/chip';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';
import { Icon } from '@pebble/components/icon/icon';
import { Notice } from '@pebble/components/notice/notice';
import { SegmentedControl } from '@pebble/components/segmented-control/segmented-control';
import type { SegmentedOption } from '@pebble/components/segmented-control/segmented-option';
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';
import { TextArea } from '@pebble/components/text-area/text-area';
import { TextField } from '@pebble/components/text-field/text-field';
import { TextFieldType } from '@pebble/components/text-field/text-field-type';
import { Intent } from '@pebble/core/intent';
import type { AttendeeDraft } from '@shared/calendar/models/attendee-draft';
import type { CalendarAttendee } from '@shared/calendar/models/calendar-attendee';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import { EditScope } from '@shared/calendar/models/edit-scope';
import type { EventDraft } from '@shared/calendar/models/event-draft';
import { InvitationResponse } from '@shared/calendar/models/invitation-response';
import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import { isCalendarId } from '@shared/calendar/models/is-calendar-id';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import { ShowAs } from '@shared/calendar/models/show-as';
import { eventTimeRange } from '@shared/calendar/recurrence/event-time-range';
import { sameRecurrenceRule } from '@shared/calendar/recurrence/same-recurrence-rule';
import { addDays } from '@shared/calendar/time/add-days';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { dayNumber } from '@shared/calendar/time/day-number';
import { formatCivilDate } from '@shared/calendar/time/format-civil-date';
import { isTimeZone } from '@shared/calendar/time/is-time-zone';
import { parseCivilDate } from '@shared/calendar/time/parse-civil-date';
import { parseInstant } from '@shared/calendar/time/parse-instant';
import type { Weekday } from '@shared/calendar/time/weekday';
import { findMailMessageLink } from '@shared/mail/find-mail-message-link';
import type { MailMessageLink } from '@shared/mail/mail-message-link';
import { weekdayIndex } from '@shared/calendar/time/weekday-index';
import { weekdayOf } from '@shared/calendar/time/weekday-of';
import { weekdaysInOrder } from '@shared/calendar/time/weekdays-in-order';

import { AppPath } from '../../../../app-path';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { enumMemberOf } from '../../enum-member-of';
import { formatDate } from '../../layout/format-date';
import { timeZoneOptions } from '../../layout/time-zone-options';
import type { AttendeeRow } from './attendee-row';
import type { CustomRepeat } from './custom-repeat';
import { customRepeatOfRule } from './custom-repeat-of-rule';
import { describeRepeat } from './describe-repeat';
import { MonthlyRepeat } from './monthly-repeat';
import { ruleForCustomRepeat } from './rule-for-custom-repeat';
import type { WeekdayToggle } from './weekday-toggle';
import { weekdayLetters } from './weekday-letters';
import { EventDialogAction } from './event-dialog-action';
import type { EventDialogData } from './event-dialog-data';
import type { EventDialogResult } from './event-dialog-result';
import type { EventFormControls } from './event-form-controls';
import { instantOfWallText } from './instant-of-wall-text';
import { reminderOptions } from './reminder-options';
import { RepeatChoice } from './repeat-choice';
import type { RepeatEnd } from './repeat-end';
import { RepeatEndChoice } from './repeat-end-choice';
import { repeatEndOfRule, repeatOfRule } from './repeat-of-rule';
import { ruleForRepeat, weekdayOrdinal } from './rule-for-repeat';
import { wallTextOf } from './wall-text-of';
import type { WallText } from './wall-text';

const statusLabels: ReadonlyMap<ResponseStatus, string> = new Map<ResponseStatus, string>([
  [ResponseStatus.Accepted, 'Accepted'],
  [ResponseStatus.Tentative, 'Maybe'],
  [ResponseStatus.Declined, 'Declined'],
  [ResponseStatus.NeedsAction, 'Not answered'],
  [ResponseStatus.None, ''],
]);
const ordinals: ReadonlyMap<number, string> = new Map<number, string>([
  [1, 'first'],
  [2, 'second'],
  [3, 'third'],
  [4, 'fourth'],
  [-1, 'last'],
]);
/** Google keeps only busy and free. */
const googleLacks: ReadonlySet<string> = new Set<string>([ShowAs.Tentative, ShowAs.Away]);
const emailPattern: RegExp = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function dateOf(text: string, timeZone: string): CivilDate {
  const date: CivilDate | undefined = parseCivilDate(text);
  if (date !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return date;
  }
  return parseCivilDate(wallTextOf(eventTimeRange(text, timeZone), timeZone).date) ?? { year: 1970, month: 1, day: 1 };
}

/**
 * Creates or changes an event: title, all-day, start and end with their time zone, repeat,
 * location, online meeting link, attendees, notes, reminder and calendar. For an invitation, shows
 * it and offers accept, maybe and decline; for a read-only calendar, only shows it.
 */
@Component({
  selector: 'app-event-dialog',
  imports: [
    ReactiveFormsModule,
    Badge,
    Button,
    Checkbox,
    Chip,
    DialogShell,
    Icon,
    Notice,
    SegmentedControl,
    Select,
    TextArea,
    TextField,
  ],
  templateUrl: './event-dialog.html',
  styleUrl: './event-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EventDialog {
  protected readonly form: FormGroup<EventFormControls>;
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly danger: ButtonVariant = ButtonVariant.Danger;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly dateType: TextFieldType = TextFieldType.Date;
  protected readonly timeType: TextFieldType = TextFieldType.Time;
  protected readonly urlType: TextFieldType = TextFieldType.Url;
  protected readonly emailType: TextFieldType = TextFieldType.Email;
  protected readonly numberType: TextFieldType = TextFieldType.Number;
  protected readonly warning: Intent = Intent.Warning;
  protected readonly info: Intent = Intent.Info;
  protected readonly responses: typeof InvitationResponse = InvitationResponse;
  protected readonly reminders: ReadonlyArray<SelectOption> = reminderOptions;
  protected readonly zones: ReadonlyArray<SelectOption> = timeZoneOptions();
  protected readonly repeatEnds: ReadonlyArray<SelectOption> = [
    { value: RepeatEndChoice.Never, label: 'Never' },
    { value: RepeatEndChoice.After, label: 'After a number of times' },
    { value: RepeatEndChoice.OnDate, label: 'On a date' },
  ];
  protected readonly scopes: ReadonlyArray<SegmentedOption>;
  protected readonly frequencies: ReadonlyArray<SelectOption> = [
    { value: RecurrenceFrequency.Daily, label: 'days' },
    { value: RecurrenceFrequency.Weekly, label: 'weeks' },
    { value: RecurrenceFrequency.Monthly, label: 'months' },
    { value: RecurrenceFrequency.Yearly, label: 'years' },
  ];
  protected readonly weekdayToggles: ReadonlyArray<WeekdayToggle>;
  protected readonly event: CalendarEvent | undefined;
  protected readonly heading: string;
  protected readonly isInvitation: boolean;
  protected readonly isReadOnly: boolean;
  protected readonly isRecurring: boolean;
  /** Graph expands its own series: their repeat is changed in Outlook. */
  protected readonly canRepeat: boolean;
  protected readonly organizer: string;
  /** The repeat came from another app with parts Orbit can't follow. */
  protected readonly isRepeatApproximate: boolean;
  /** The ways the chosen calendar can show the time (Google keeps only busy and free). */
  protected readonly showAsOptions: Signal<ReadonlyArray<SelectOption>>;
  protected readonly myResponse: string;
  protected readonly calendarOptions: ReadonlyArray<SelectOption>;
  protected readonly attendees: WritableSignal<ReadonlyArray<AttendeeDraft>>;
  protected readonly error: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly attendeeError: WritableSignal<string | undefined> = signal<string | undefined>(undefined);

  protected readonly isAllDay: Signal<boolean>;
  protected readonly repeat: Signal<RepeatChoice>;
  protected readonly repeatEnd: Signal<RepeatEndChoice>;
  protected readonly calendarId: Signal<string>;
  protected readonly meetingUrl: Signal<string>;
  protected readonly repeatOptions: Signal<ReadonlyArray<SelectOption>>;
  protected readonly attendeeRows: Signal<ReadonlyArray<AttendeeRow>>;
  protected readonly showsRepeatEnd: Signal<boolean>;
  protected readonly showsCount: Signal<boolean>;
  protected readonly showsUntil: Signal<boolean>;
  protected readonly cannotInvite: Signal<boolean>;
  protected readonly canJoin: Signal<boolean>;
  protected readonly isBuilder: Signal<boolean>;
  protected readonly customFrequency: Signal<RecurrenceFrequency>;
  protected readonly customWeekdays: WritableSignal<ReadonlyArray<Weekday>>;
  protected readonly monthlyOptions: Signal<ReadonlyArray<SelectOption>>;
  protected readonly repeatSentence: Signal<string>;
  /** A whole Outlook or Google series stays in its calendar; one occurrence of it can move. */
  protected readonly isCalendarLocked: Signal<boolean>;

  /** The email this event was made from, when its notes link to one. */
  protected readonly mailLink: Signal<MailMessageLink | undefined>;

  private readonly previousAttendees: ReadonlyArray<CalendarAttendee>;
  private readonly customRule: RecurrenceRule | undefined;

  public constructor(
    formBuilder: NonNullableFormBuilder,
    private readonly dialogRef: DialogRef<EventDialogResult>,
    private readonly bridge: OrbitBridge,
    private readonly router: Router,
    @Inject(DIALOG_DATA) private readonly data: EventDialogData,
  ) {
    const { event, occurrence, timeZone } = data;
    this.event = event;
    this.isInvitation = event?.isInvitation === true;
    const calendar: CalendarSummary | undefined = data.calendars.find(
      (item: CalendarSummary): boolean => item.id === (event?.calendarId ?? data.defaultCalendarId),
    );
    this.isReadOnly = event !== undefined && (event.isReadOnly || calendar?.isReadOnly === true);
    this.isRecurring = occurrence?.isRecurring === true;
    this.isRepeatApproximate = event?.recurrence?.original !== undefined;
    this.heading =
      event === undefined ? 'New event' : this.isInvitation ? 'Invitation' : this.isReadOnly ? 'Event' : 'Edit event';
    this.organizer =
      event?.organizer === undefined
        ? ''
        : event.organizer.name === ''
          ? event.organizer.email
          : `${event.organizer.name} (${event.organizer.email})`;
    this.myResponse = statusLabels.get(event?.myResponse ?? ResponseStatus.None) ?? '';
    this.previousAttendees = event?.attendees ?? [];
    this.customRule = event?.recurrence ?? data.seriesRule;
    // A series Outlook or Google expanded shows its own repeat once Orbit has fetched it.
    this.canRepeat = !this.isInvitation && (event?.isSeriesInstance !== true || data.seriesRule !== undefined);
    const canSplit: boolean = event?.isSeriesInstance !== true || data.seriesRule !== undefined;
    this.scopes = [
      { value: EditScope.Occurrence, label: 'This event' },
      ...(canSplit ? [{ value: EditScope.Following, label: 'This and following' }] : []),
      { value: EditScope.Series, label: 'All events' },
    ];
    this.attendees = signal<ReadonlyArray<AttendeeDraft>>(
      event === undefined && data.prefill !== undefined
        ? data.prefill.attendees
        : this.previousAttendees.map((attendee: CalendarAttendee): AttendeeDraft => ({
            email: attendee.email,
            name: attendee.name,
            isOptional: attendee.isOptional,
          })),
    );
    const writable: ReadonlyArray<CalendarSummary> = data.calendars.filter(
      (item: CalendarSummary): boolean =>
        (!item.isReadOnly && item.source !== CalendarSourceKind.Subscribed) || item.id === event?.calendarId,
    );
    this.calendarOptions = writable.map((item: CalendarSummary): SelectOption => ({
      value: item.id,
      label: item.accountLabel === '' ? item.name : `${item.name} · ${item.accountLabel}`,
    }));

    const start: string = occurrence?.start ?? event?.start ?? data.start;
    const end: string = occurrence?.end ?? event?.end ?? data.end;
    const isAllDay: boolean = event?.isAllDay ?? data.isAllDay;
    const zone: string = event?.timeZone ?? timeZone;
    const startDate: CivilDate = dateOf(start, zone);
    const lastDate: CivilDate = isAllDay ? addDays(dateOf(end, zone), -1) : dateOf(end, zone);
    const startText: WallText = isAllDay
      ? { date: formatCivilDate(startDate), time: '09:00' }
      : wallTextOf(eventTimeRange(start, zone), zone);
    const endText: WallText = isAllDay
      ? { date: formatCivilDate(lastDate), time: '10:00' }
      : wallTextOf(eventTimeRange(end, zone), zone);
    const seriesStart: CivilDate =
      event === undefined || event.isSeriesInstance ? startDate : dateOf(event.start, zone);
    const repeatEnd: RepeatEnd = repeatEndOfRule(this.customRule, zone, formatCivilDate(addDays(startDate, 90)));
    const initialRepeat: RepeatChoice = repeatOfRule(this.customRule, seriesStart);
    const builder: CustomRepeat | undefined =
      this.customRule === undefined ? undefined : customRepeatOfRule(this.customRule, seriesStart);
    const shownRepeat: RepeatChoice =
      initialRepeat === RepeatChoice.Custom && builder !== undefined ? RepeatChoice.Builder : initialRepeat;
    this.customWeekdays = signal<ReadonlyArray<Weekday>>(builder?.weekdays ?? [weekdayOf(startDate)]);
    const reminder: number | undefined =
      event === undefined ? data.settings.defaultReminderMinutes : event.reminderMinutes;
    this.form = formBuilder.group<EventFormControls>({
      title: formBuilder.control<string>(event?.title ?? data.prefill?.title ?? ''),
      calendarId: formBuilder.control<string>(event?.calendarId ?? data.defaultCalendarId),
      isAllDay: formBuilder.control<boolean>(isAllDay),
      startDate: formBuilder.control<string>(startText.date),
      startTime: formBuilder.control<string>(startText.time),
      endDate: formBuilder.control<string>(endText.date),
      endTime: formBuilder.control<string>(endText.time),
      timeZone: formBuilder.control<string>(zone),
      repeat: formBuilder.control<string>(shownRepeat),
      repeatEnd: formBuilder.control<string>(repeatEnd.choice),
      repeatCount: formBuilder.control<string>(String(repeatEnd.count)),
      repeatUntil: formBuilder.control<string>(repeatEnd.until),
      customInterval: formBuilder.control<string>(String(builder?.interval ?? 1)),
      customFrequency: formBuilder.control<string>(builder?.frequency ?? RecurrenceFrequency.Weekly),
      customMonthly: formBuilder.control<string>(builder?.monthly ?? MonthlyRepeat.DayOfMonth),
      location: formBuilder.control<string>(event?.location ?? ''),
      onlineMeetingUrl: formBuilder.control<string>(event?.onlineMeetingUrl ?? ''),
      attendee: formBuilder.control<string>(''),
      notes: formBuilder.control<string>(event?.notes ?? data.prefill?.notes ?? ''),
      reminder: formBuilder.control<string>(reminder === undefined ? '' : String(reminder)),
      showAs: formBuilder.control<string>(event?.showAs ?? ''),
      isPrivate: formBuilder.control<boolean>(event?.isPrivate === true),
      scope: formBuilder.control<string>(this.isRecurring ? EditScope.Occurrence : EditScope.Series),
    });
    if (this.isReadOnly || this.isInvitation) {
      this.form.disable();
      if (this.isInvitation && !this.isReadOnly) {
        // An invitation's reminder is the user's own.
        this.form.controls.reminder.enable();
      }
    }
    const controls: EventFormControls = this.form.controls;
    this.isAllDay = toSignal(controls.isAllDay.valueChanges, { initialValue: controls.isAllDay.value });
    const repeatText: Signal<string> = toSignal(controls.repeat.valueChanges, { initialValue: controls.repeat.value });
    const repeatEndText: Signal<string> = toSignal(controls.repeatEnd.valueChanges, {
      initialValue: controls.repeatEnd.value,
    });
    this.repeat = computed<RepeatChoice>(
      (): RepeatChoice => enumMemberOf(Object.values(RepeatChoice), repeatText()) ?? RepeatChoice.None,
    );
    this.repeatEnd = computed<RepeatEndChoice>(
      (): RepeatEndChoice => enumMemberOf(Object.values(RepeatEndChoice), repeatEndText()) ?? RepeatEndChoice.Never,
    );
    this.calendarId = toSignal(controls.calendarId.valueChanges, { initialValue: controls.calendarId.value });
    this.meetingUrl = toSignal(controls.onlineMeetingUrl.valueChanges, {
      initialValue: controls.onlineMeetingUrl.value,
    });
    const startDateValue: Signal<string> = toSignal(controls.startDate.valueChanges, {
      initialValue: controls.startDate.value,
    });
    this.repeatOptions = computed<ReadonlyArray<SelectOption>>((): ReadonlyArray<SelectOption> => {
      const date: CivilDate = parseCivilDate(startDateValue()) ?? startDate;
      const weekday: string = formatDate(date, { weekday: 'long' });
      const options: Array<SelectOption> = [
        { value: RepeatChoice.None, label: 'Does not repeat' },
        { value: RepeatChoice.Daily, label: 'Every day' },
        { value: RepeatChoice.Weekdays, label: 'Every weekday (Monday to Friday)' },
        { value: RepeatChoice.Weekly, label: `Every week on ${weekday}` },
        { value: RepeatChoice.Fortnightly, label: `Every other week on ${weekday}` },
        { value: RepeatChoice.Monthly, label: `Every month on day ${String(date.day)}` },
        {
          value: RepeatChoice.MonthlyWeekday,
          label: `Every month on the ${ordinals.get(weekdayOrdinal(date)) ?? ''} ${weekday}`,
        },
        { value: RepeatChoice.Yearly, label: `Every year on ${formatDate(date, { day: 'numeric', month: 'long' })}` },
        { value: RepeatChoice.Builder, label: 'Custom…' },
      ];
      if (this.customRule !== undefined && this.repeat() === RepeatChoice.Custom) {
        options.push({ value: RepeatChoice.Custom, label: 'As set in another app' });
      }
      return options;
    });
    this.attendeeRows = computed<ReadonlyArray<AttendeeRow>>((): ReadonlyArray<AttendeeRow> =>
      this.attendees().map((attendee: AttendeeDraft): AttendeeRow => ({
        attendee,
        label: attendee.name === '' ? attendee.email : `${attendee.name} <${attendee.email}>`,
        status:
          statusLabels.get(
            this.previousAttendees.find((old: CalendarAttendee): boolean => old.email === attendee.email)?.response ??
              ResponseStatus.None,
          ) ?? '',
      })),
    );
    this.showsRepeatEnd = computed<boolean>((): boolean => this.repeat() !== RepeatChoice.None);
    this.showsCount = computed<boolean>(
      (): boolean => this.showsRepeatEnd() && this.repeatEnd() === RepeatEndChoice.After,
    );
    this.showsUntil = computed<boolean>(
      (): boolean => this.showsRepeatEnd() && this.repeatEnd() === RepeatEndChoice.OnDate,
    );
    this.cannotInvite = computed<boolean>((): boolean => {
      const chosen: CalendarSummary | undefined = data.calendars.find(
        (item: CalendarSummary): boolean => item.id === this.calendarId(),
      );
      return this.attendees().length > 0 && chosen?.source === CalendarSourceKind.Local && !this.isInvitation;
    });
    this.canJoin = computed<boolean>((): boolean => /^https:\/\//i.test(this.meetingUrl()));
    this.isBuilder = computed<boolean>((): boolean => this.repeat() === RepeatChoice.Builder);
    this.showAsOptions = computed<ReadonlyArray<SelectOption>>((): ReadonlyArray<SelectOption> => {
      const chosen: CalendarSummary | undefined = data.calendars.find(
        (item: CalendarSummary): boolean => item.id === this.calendarId(),
      );
      const all: ReadonlyArray<SelectOption> = [
        { value: '', label: 'Calendar’s default' },
        { value: ShowAs.Busy, label: 'Busy' },
        { value: ShowAs.Free, label: 'Free' },
        { value: ShowAs.Tentative, label: 'Tentative' },
        { value: ShowAs.Away, label: 'Away' },
      ];
      return chosen?.source === CalendarSourceKind.Google
        ? all.filter((option: SelectOption): boolean => !googleLacks.has(option.value))
        : all;
    });
    const frequencyText: Signal<string> = toSignal(controls.customFrequency.valueChanges, {
      initialValue: controls.customFrequency.value,
    });
    const intervalText: Signal<string> = toSignal(controls.customInterval.valueChanges, {
      initialValue: controls.customInterval.value,
    });
    const monthlyText: Signal<string> = toSignal(controls.customMonthly.valueChanges, {
      initialValue: controls.customMonthly.value,
    });
    const countText: Signal<string> = toSignal(controls.repeatCount.valueChanges, {
      initialValue: controls.repeatCount.value,
    });
    const untilText: Signal<string> = toSignal(controls.repeatUntil.valueChanges, {
      initialValue: controls.repeatUntil.value,
    });
    this.customFrequency = computed<RecurrenceFrequency>(
      (): RecurrenceFrequency =>
        enumMemberOf(Object.values(RecurrenceFrequency), frequencyText()) ?? RecurrenceFrequency.Weekly,
    );
    const weekStart: Weekday = data.settings.weekStart;
    this.weekdayToggles = [
      ...weekdaysInOrder.slice(weekdayIndex(weekStart)),
      ...weekdaysInOrder.slice(0, weekdayIndex(weekStart)),
    ].map((weekday: Weekday): WeekdayToggle => ({
      weekday,
      short: weekdayLetters.get(weekday) ?? '',
      label: formatDate(addDays({ year: 2026, month: 11, day: 22 }, weekdayIndex(weekday)), { weekday: 'long' }),
    }));
    this.monthlyOptions = computed<ReadonlyArray<SelectOption>>((): ReadonlyArray<SelectOption> => {
      const date: CivilDate = parseCivilDate(startDateValue()) ?? startDate;
      const weekday: string = formatDate(date, { weekday: 'long' });
      const ordinal: string = ordinals.get(weekdayOrdinal(date)) ?? '';
      const isYearly: boolean = this.customFrequency() === RecurrenceFrequency.Yearly;
      const month: string = formatDate(date, { month: 'long' });
      return [
        {
          value: MonthlyRepeat.DayOfMonth,
          label: isYearly ? `On ${formatDate(date, { day: 'numeric', month: 'long' })}` : `On day ${String(date.day)}`,
        },
        {
          value: MonthlyRepeat.WeekdayOfMonth,
          label: isYearly ? `On the ${ordinal} ${weekday} of ${month}` : `On the ${ordinal} ${weekday}`,
        },
      ];
    });
    this.repeatSentence = computed<string>((): string => {
      const date: CivilDate = parseCivilDate(startDateValue()) ?? startDate;
      const rule: RecurrenceRule | undefined = ruleForRepeat(
        RepeatChoice.Builder,
        date,
        { choice: this.repeatEnd(), count: Number(countText()) || 1, until: untilText() },
        this.isAllDay(),
        zone,
        weekStart,
        ruleForCustomRepeat(this.customOf(intervalText(), monthlyText()), date, weekStart),
      );
      return rule === undefined ? '' : describeRepeat(rule, date, zone);
    });
    const notesText: Signal<string> = toSignal(controls.notes.valueChanges, { initialValue: controls.notes.value });
    this.mailLink = computed<MailMessageLink | undefined>((): MailMessageLink | undefined =>
      findMailMessageLink(notesText()),
    );
    const scopeText: Signal<string> = toSignal(controls.scope.valueChanges, { initialValue: controls.scope.value });
    const locksCalendar: boolean = event?.isSeriesInstance === true && !this.isInvitation && !this.isReadOnly;
    this.isCalendarLocked = computed<boolean>(
      (): boolean => locksCalendar && enumMemberOf(Object.values(EditScope), scopeText()) === EditScope.Series,
    );
    controls.scope.valueChanges.pipe(takeUntilDestroyed()).subscribe((scope: string): void => {
      if (event === undefined || !locksCalendar) {
        return;
      }
      if (enumMemberOf(Object.values(EditScope), scope) === EditScope.Series) {
        controls.calendarId.setValue(event.calendarId);
        controls.calendarId.disable();
      } else {
        controls.calendarId.enable();
      }
    });
  }

  protected cancel(): void {
    this.dialogRef.close();
  }

  /** Opens the email the notes link to, in Mail, leaving the event as it was. */
  protected openEmail(): void {
    const link: MailMessageLink | undefined = this.mailLink();
    if (link === undefined) {
      return;
    }
    this.dialogRef.close();
    void this.router.navigate(['/', AppPath.Mail], {
      queryParams: { openAccount: link.accountId, openMessage: link.messageId },
    });
  }

  protected addAttendee(): void {
    const email: string = this.form.controls.attendee.value.trim().toLowerCase();
    if (email === '') {
      return;
    }
    if (!emailPattern.test(email)) {
      this.attendeeError.set('That is not an email address.');
      return;
    }
    this.attendeeError.set(undefined);
    if (!this.attendees().some((attendee: AttendeeDraft): boolean => attendee.email === email)) {
      this.attendees.update((list: ReadonlyArray<AttendeeDraft>): ReadonlyArray<AttendeeDraft> => [
        ...list,
        { email, name: '', isOptional: false },
      ]);
    }
    this.form.controls.attendee.setValue('');
  }

  protected removeAttendee(email: string): void {
    this.attendees.update((list: ReadonlyArray<AttendeeDraft>): ReadonlyArray<AttendeeDraft> =>
      list.filter((attendee: AttendeeDraft): boolean => attendee.email !== email),
    );
  }

  protected async join(): Promise<void> {
    await this.bridge.app.openExternal({ url: this.meetingUrl() });
  }

  protected answer(response: InvitationResponse): void {
    const event: CalendarEvent | undefined = this.event;
    if (event !== undefined) {
      this.dialogRef.close({ action: EventDialogAction.Respond, respond: { eventId: event.id, response } });
    }
  }

  protected remove(): void {
    const event: CalendarEvent | undefined = this.event;
    if (event === undefined) {
      return;
    }
    const scope: EditScope = this.scope();
    this.dialogRef.close({
      action: EventDialogAction.Delete,
      remove: {
        eventId: event.id,
        scope,
        occurrenceStart: scope === EditScope.Series ? undefined : this.data.occurrence?.occurrenceStart,
      },
    });
  }

  protected save(): void {
    if (this.isReadOnly) {
      this.dialogRef.close();
      return;
    }
    this.addAttendee();
    const draft: EventDraft | undefined = this.draft();
    if (draft === undefined) {
      return;
    }
    const scope: EditScope = this.scope();
    // An Outlook or Google series sends its repeat only when the user changed it.
    const repeatChanged: boolean | undefined =
      this.event?.isSeriesInstance === true && this.data.seriesRule !== undefined && scope === EditScope.Series
        ? !sameRecurrenceRule(draft.recurrence, this.data.seriesRule)
        : undefined;
    this.dialogRef.close({
      action: EventDialogAction.Save,
      save: {
        eventId: this.event?.id,
        scope,
        occurrenceStart: scope === EditScope.Series ? undefined : this.data.occurrence?.occurrenceStart,
        draft: repeatChanged === false ? { ...draft, recurrence: undefined } : draft,
        repeatChanged,
      },
    });
  }

  protected toggleWeekday(weekday: Weekday): void {
    this.customWeekdays.update((days: ReadonlyArray<Weekday>): ReadonlyArray<Weekday> => {
      const next: ReadonlyArray<Weekday> = days.includes(weekday)
        ? days.filter((day: Weekday): boolean => day !== weekday)
        : [...days, weekday];
      // A weekly repeat keeps at least one day.
      return next.length === 0 ? days : next;
    });
  }

  private customOf(interval: string, monthly: string): CustomRepeat {
    return {
      frequency: this.customFrequency(),
      interval: Number(interval) || 1,
      weekdays: this.customWeekdays(),
      monthly: enumMemberOf(Object.values(MonthlyRepeat), monthly) ?? MonthlyRepeat.DayOfMonth,
    };
  }

  private scope(): EditScope {
    const chosen: EditScope | undefined = enumMemberOf(Object.values(EditScope), this.form.controls.scope.value);
    return this.isRecurring && chosen !== undefined ? chosen : EditScope.Series;
  }

  private draft(): EventDraft | undefined {
    const value: ReturnType<FormGroup<EventFormControls>['getRawValue']> = this.form.getRawValue();
    const calendarId: string = value.calendarId;
    if (!isCalendarId(calendarId)) {
      this.error.set('Choose a calendar.');
      return undefined;
    }
    const zone: string = isTimeZone(value.timeZone) ? value.timeZone : this.data.timeZone;
    const startDate: CivilDate | undefined = parseCivilDate(value.startDate);
    const endDate: CivilDate | undefined = parseCivilDate(value.endDate);
    if (startDate === undefined || endDate === undefined) {
      this.error.set('Enter a start and end date.');
      return undefined;
    }
    let start: string;
    let end: string;
    if (value.isAllDay) {
      if (dayNumber(endDate) < dayNumber(startDate)) {
        this.error.set('The event must end on or after the day it starts.');
        return undefined;
      }
      start = formatCivilDate(startDate);
      end = formatCivilDate(addDays(endDate, 1));
    } else {
      const startInstant: number | undefined = instantOfWallText(
        { date: value.startDate, time: value.startTime },
        zone,
      );
      const endInstant: number | undefined = instantOfWallText({ date: value.endDate, time: value.endTime }, zone);
      if (startInstant === undefined || endInstant === undefined) {
        this.error.set('Enter a start and end time.');
        return undefined;
      }
      if (endInstant <= startInstant) {
        this.error.set('The event must end after it starts.');
        return undefined;
      }
      start = new Date(startInstant).toISOString();
      end = new Date(endInstant).toISOString();
    }
    const url: string = value.onlineMeetingUrl.trim();
    if (url !== '' && !/^https?:\/\/\S+$/i.test(url)) {
      this.error.set('The meeting link must be a web address.');
      return undefined;
    }
    [start, end] = this.seriesTimes(start, end, value.isAllDay);
    const repeatChoice: RepeatChoice = enumMemberOf(Object.values(RepeatChoice), value.repeat) ?? RepeatChoice.None;
    const endChoice: RepeatEndChoice =
      enumMemberOf(Object.values(RepeatEndChoice), value.repeatEnd) ?? RepeatEndChoice.Never;
    const seriesStart: CivilDate = dateOf(start, zone);
    this.error.set(undefined);
    return {
      calendarId,
      title: value.title.trim(),
      location: value.location.trim(),
      notes: value.notes,
      onlineMeetingUrl: url,
      isAllDay: value.isAllDay,
      start,
      end,
      timeZone: zone,
      recurrence: this.canRepeat
        ? ruleForRepeat(
            repeatChoice,
            seriesStart,
            { choice: endChoice, count: Number(value.repeatCount) || 1, until: value.repeatUntil },
            value.isAllDay,
            zone,
            this.data.settings.weekStart,
            repeatChoice === RepeatChoice.Builder
              ? ruleForCustomRepeat(
                  this.customOf(value.customInterval, value.customMonthly),
                  seriesStart,
                  this.data.settings.weekStart,
                )
              : this.customRule,
          )
        : undefined,
      attendees: this.attendees(),
      reminderMinutes: value.reminder === '' ? undefined : Number(value.reminder),
      showAs: enumMemberOf(Object.values(ShowAs), value.showAs),
      isPrivate: value.isPrivate ? true : this.event?.isPrivate === undefined ? undefined : false,
    };
  }

  /**
   * A change to a whole series Orbit expands itself moves the series by as much as the user moved
   * this occurrence, rather than moving the series to this occurrence's date.
   */
  private seriesTimes(start: string, end: string, isAllDay: boolean): readonly [string, string] {
    const { event, occurrence } = this.data;
    if (
      this.scope() !== EditScope.Series ||
      event?.recurrence === undefined ||
      event.isSeriesInstance ||
      occurrence?.occurrenceStart === undefined
    ) {
      return [start, end];
    }
    if (isAllDay) {
      const shift: number = dayNumber(dateOf(start, 'UTC')) - dayNumber(dateOf(occurrence.start, 'UTC'));
      const length: number = dayNumber(dateOf(end, 'UTC')) - dayNumber(dateOf(start, 'UTC'));
      const first: CivilDate = addDays(dateOf(event.start, 'UTC'), shift);
      return [formatCivilDate(first), formatCivilDate(addDays(first, length))];
    }
    const occurrenceStart: number | undefined = parseInstant(occurrence.start);
    const seriesStart: number | undefined = parseInstant(event.start);
    if (occurrenceStart === undefined || seriesStart === undefined) {
      return [start, end];
    }
    const moved: number = seriesStart + Date.parse(start) - occurrenceStart;
    return [new Date(moved).toISOString(), new Date(moved + Date.parse(end) - Date.parse(start)).toISOString()];
  }
}
