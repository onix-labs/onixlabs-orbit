import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  Inject,
  type Signal,
  signal,
  viewChild,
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
import type { StagedEventFile } from '@shared/calendar/files/staged-event-file';
import type { StagedEventFileId } from '@shared/calendar/files/staged-event-file-id';
import type { CalendarAttendee } from '@shared/calendar/models/calendar-attendee';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { CalendarColor } from '@shared/calendar/models/calendar-color';
import type { EventCategory } from '@shared/calendar/models/event-category';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import { EditScope } from '@shared/calendar/models/edit-scope';
import type { EventAttachment } from '@shared/calendar/models/event-attachment';
import type { EventDraft } from '@shared/calendar/models/event-draft';
import { InvitationResponse } from '@shared/calendar/models/invitation-response';
import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import { isCalendarId } from '@shared/calendar/models/is-calendar-id';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import type { ReminderLeads } from '@shared/calendar/models/reminder-leads';
import { reminderLeadsOf } from '@shared/calendar/models/reminder-leads-of';
import { ShowAs } from '@shared/calendar/models/show-as';
import { formattedNotesOf } from '@shared/calendar/text/formatted-notes-of';
import { plainTextOfHtml } from '@shared/calendar/text/plain-text-of-html';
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
import { weekdayOf } from '@shared/calendar/time/weekday-of';

import { AppPath } from '../../../../app-path';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { enumMemberOf } from '../../enum-member-of';
import { formatDate } from '../../layout/format-date';
import { timeZoneOptions } from '../../layout/time-zone-options';
import type { CustomRepeat } from '../../../../shared/ui/repeat-builder/custom-repeat';
import { customRepeatOfRule } from './custom-repeat-of-rule';
import { describeRepeat } from './describe-repeat';
import { MonthlyRepeat } from '../../../../shared/ui/repeat-builder/monthly-repeat';
import { ruleForCustomRepeat } from './rule-for-custom-repeat';
import { RepeatBuilder } from '../../../../shared/ui/repeat-builder/repeat-builder';
import type { RepeatBuilderValue } from '../../../../shared/ui/repeat-builder/repeat-builder-value';
import { weekdayOrdinalNames } from '../../../../shared/ui/repeat-builder/weekday-ordinal-names';
import { EventDialogAction } from './event-dialog-action';
import type { EventDialogData } from './event-dialog-data';
import type { EventDialogResult } from './event-dialog-result';
import type { EventFormControls } from './event-form-controls';
import { instantOfWallText } from './instant-of-wall-text';
import { EventNotesHtml } from '../../services/event-notes-html';
import { EventAttachments } from '../event-attachments/event-attachments';
import { EventLabels } from '../event-labels/event-labels';
import { NotesEditor } from '../notes-editor/notes-editor';
import { eventColorsFor, keepsCategories } from '../event-labels/label-support';
import { moreReminderLimit } from '../more-reminders/more-reminder-limit';
import { MoreReminders } from '../more-reminders/more-reminders';
import { reminderOptions } from './reminder-options';
import { RepeatChoice } from './repeat-choice';
import type { RepeatEnd } from '../../../../shared/ui/repeat-builder/repeat-end';
import { repeatEndOfRule, repeatOfRule } from './repeat-of-rule';
import { weekdayOrdinal } from '@shared/calendar/time/weekday-ordinal';
import { ruleForRepeat } from './rule-for-repeat';
import { wallTextOf } from './wall-text-of';
import type { WallText } from './wall-text';
import { AttendeePicker } from '../attendee-picker/attendee-picker';
import { InvitationReply } from '../invitation-reply/invitation-reply';
import type { ProposedTime } from '../invitation-reply/proposed-time';
import { MeetingOptions } from '../meeting-options/meeting-options';
import type { MeetingSpan } from '../scheduling-view/meeting-span';
import { SchedulingView } from '../scheduling-view/scheduling-view';

const statusLabels: ReadonlyMap<ResponseStatus, string> = new Map<ResponseStatus, string>([
  [ResponseStatus.Accepted, 'Accepted'],
  [ResponseStatus.Tentative, 'Maybe'],
  [ResponseStatus.Declined, 'Declined'],
  [ResponseStatus.NeedsAction, 'Not answered'],
  [ResponseStatus.None, ''],
]);
/** Google keeps only busy and free. */
const googleLacks: ReadonlySet<string> = new Set<string>([ShowAs.Tentative, ShowAs.Away]);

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
    DialogShell,
    Icon,
    Notice,
    SegmentedControl,
    Select,
    TextArea,
    TextField,
    RepeatBuilder,
    AttendeePicker,
    MeetingOptions,
    InvitationReply,
    SchedulingView,
    MoreReminders,
    EventLabels,
    NotesEditor,
    EventAttachments,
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
  protected readonly numberType: TextFieldType = TextFieldType.Number;
  protected readonly warning: Intent = Intent.Warning;
  protected readonly info: Intent = Intent.Info;
  protected readonly responses: typeof InvitationResponse = InvitationResponse;
  protected readonly reminders: ReadonlyArray<SelectOption> = reminderOptions;
  protected readonly zones: ReadonlyArray<SelectOption> = timeZoneOptions();
  /** For a flight: the end on the destination's clock, or the start's zone. */
  protected readonly endZones: ReadonlyArray<SelectOption> = [
    { value: '', label: 'Same as the start' },
    ...timeZoneOptions(),
  ];
  protected readonly scopes: ReadonlyArray<SegmentedOption>;
  protected readonly weekStart: Weekday;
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
  /** Reminders beyond the first (a day before as well as ten minutes before). */
  protected readonly moreReminders: WritableSignal<ReadonlyArray<number>>;
  /** How many more the chosen calendar keeps: none in Outlook, so the choice is hidden there. */
  protected readonly moreReminderLimit: Signal<number>;
  /** Whether a first reminder is chosen, for further ones to be offered. */
  protected readonly hasReminder: Signal<boolean>;
  /** The notes formatted, as safe HTML; `undefined` while they are plain text. */
  protected readonly notesHtml: WritableSignal<string | undefined>;
  /** The user's own labels for the event. */
  protected readonly categories: WritableSignal<ReadonlyArray<string>>;
  /** The event's own colour; `undefined` for its calendar's. */
  protected readonly eventColor: WritableSignal<CalendarColor | undefined>;
  /** Whether the chosen calendar keeps categories (Google doesn't). */
  protected readonly keepsCategories: Signal<boolean>;
  /** The colours the chosen calendar can give an event (none in Outlook). */
  protected readonly eventColors: Signal<ReadonlyArray<CalendarColor>>;
  /** The categories the chosen calendar's account keeps (Outlook's list), with colours, to offer. */
  protected readonly knownCategories: Signal<ReadonlyArray<EventCategory>>;
  protected readonly myResponse: string;
  protected readonly calendarOptions: ReadonlyArray<SelectOption>;
  protected readonly attendees: WritableSignal<ReadonlyArray<AttendeeDraft>>;
  protected readonly error: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  /** Meetings: a Teams or Meet call to ask for, and the account a meeting on Orbit's own calendar is sent from. */
  protected readonly addVideoCall: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly organizerAccountId: WritableSignal<string> = signal<string>('');
  /** Each person's answer, by address. */
  protected readonly attendeeStatuses: ReadonlyMap<string, string>;
  /** The service of the calendar chosen. */
  protected readonly chosenSource: Signal<CalendarSourceKind | undefined>;
  protected readonly hasAttendees: Signal<boolean>;
  protected readonly hasLink: Signal<boolean>;
  /** An invitation's note and new time: Outlook alone takes a proposal through its API. */
  protected readonly canPropose: boolean;
  protected readonly comment: WritableSignal<string> = signal<string>('');
  protected readonly proposalStart: WallText;
  protected readonly proposalEnd: WallText;
  /** The meeting's times as typed, for the scheduling view; `undefined` while they don't make a time. */
  protected readonly typedTimes: Signal<MeetingSpan | undefined>;
  /** The zone the user sees the calendar in, which the scheduling view is drawn in. */
  protected readonly viewTimeZone: string;

  protected readonly isAllDay: Signal<boolean>;
  protected readonly repeat: Signal<RepeatChoice>;
  protected readonly calendarId: Signal<string>;
  protected readonly meetingUrl: Signal<string>;
  protected readonly repeatOptions: Signal<ReadonlyArray<SelectOption>>;
  protected readonly showsRepeatEnd: Signal<boolean>;
  protected readonly canJoin: Signal<boolean>;
  protected readonly isBuilder: Signal<boolean>;
  /** The Custom… builder's repeat, and when any repeat ends. */
  protected readonly builderValue: WritableSignal<RepeatBuilderValue>;
  /** The day the builder repeats from: the start date as typed. */
  protected readonly builderStart: Signal<CivilDate>;
  protected readonly repeatSentence: Signal<string>;
  /** A whole Outlook or Google series stays in its calendar; one occurrence of it can move. */
  protected readonly isCalendarLocked: Signal<boolean>;

  /** Files added in this window, sent once the event is saved (Outlook only). */
  protected readonly pendingFiles: WritableSignal<ReadonlyArray<StagedEventFile>> = signal<
    ReadonlyArray<StagedEventFile>
  >([]);
  /** The event's files the user removed here, taken off once it is saved. */
  protected readonly removedFiles: WritableSignal<ReadonlyArray<EventAttachment>> = signal<
    ReadonlyArray<EventAttachment>
  >([]);
  /** Files can be added and removed: an Outlook event the user may change, in its own calendar. */
  protected readonly canChangeFiles: Signal<boolean>;
  /** Why "Add files" is unavailable here, for a calendar that can't take them from Orbit. */
  protected readonly cannotAddFilesReason: Signal<string | undefined>;
  /** Whether the attachments part shows at all. */
  protected readonly showsAttachments: Signal<boolean>;

  /** The email this event was made from, when its notes link to one. */
  protected readonly mailLink: Signal<MailMessageLink | undefined>;

  private readonly previousAttendees: ReadonlyArray<CalendarAttendee>;
  private readonly picker: Signal<AttendeePicker | undefined> = viewChild(AttendeePicker);
  private readonly reply: Signal<InvitationReply | undefined> = viewChild(InvitationReply);
  private readonly customRule: RecurrenceRule | undefined;
  /** Set once the window closes with Save, which hands the added files to the event. */
  private isSaved: boolean = false;

  public constructor(
    formBuilder: NonNullableFormBuilder,
    private readonly dialogRef: DialogRef<EventDialogResult>,
    private readonly bridge: OrbitBridge,
    private readonly router: Router,
    private readonly notesSafety: EventNotesHtml,
    @Inject(DIALOG_DATA) private readonly data: EventDialogData,
    destroyRef: DestroyRef,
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
    const endZone: string = event?.endTimeZone ?? zone;
    const startDate: CivilDate = dateOf(start, zone);
    const lastDate: CivilDate = isAllDay ? addDays(dateOf(end, zone), -1) : dateOf(end, endZone);
    const startText: WallText = isAllDay
      ? { date: formatCivilDate(startDate), time: '09:00' }
      : wallTextOf(eventTimeRange(start, zone), zone);
    const endText: WallText = isAllDay
      ? { date: formatCivilDate(lastDate), time: '10:00' }
      : wallTextOf(eventTimeRange(end, endZone), endZone);
    const seriesStart: CivilDate =
      event === undefined || event.isSeriesInstance ? startDate : dateOf(event.start, zone);
    const repeatEnd: RepeatEnd = repeatEndOfRule(this.customRule, zone, formatCivilDate(addDays(startDate, 90)));
    const initialRepeat: RepeatChoice = repeatOfRule(this.customRule, seriesStart);
    const builder: CustomRepeat | undefined =
      this.customRule === undefined ? undefined : customRepeatOfRule(this.customRule, seriesStart);
    const shownRepeat: RepeatChoice =
      initialRepeat === RepeatChoice.Custom && builder !== undefined ? RepeatChoice.Builder : initialRepeat;
    this.builderValue = signal<RepeatBuilderValue>({
      repeat: builder ?? {
        frequency: RecurrenceFrequency.Weekly,
        interval: 1,
        weekdays: [weekdayOf(startDate)],
        monthly: MonthlyRepeat.DayOfMonth,
      },
      end: repeatEnd,
    });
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
      endTimeZone: formBuilder.control<string>(event?.endTimeZone ?? ''),
      repeat: formBuilder.control<string>(shownRepeat),
      location: formBuilder.control<string>(event?.location ?? ''),
      onlineMeetingUrl: formBuilder.control<string>(event?.onlineMeetingUrl ?? ''),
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
    this.repeat = computed<RepeatChoice>(
      (): RepeatChoice => enumMemberOf(Object.values(RepeatChoice), repeatText()) ?? RepeatChoice.None,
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
          label: `Every month on the ${weekdayOrdinalNames.get(weekdayOrdinal(date)) ?? ''} ${weekday}`,
        },
        { value: RepeatChoice.Yearly, label: `Every year on ${formatDate(date, { day: 'numeric', month: 'long' })}` },
        { value: RepeatChoice.Builder, label: 'Custom…' },
      ];
      if (this.customRule !== undefined && this.repeat() === RepeatChoice.Custom) {
        options.push({ value: RepeatChoice.Custom, label: 'As set in another app' });
      }
      return options;
    });
    this.attendeeStatuses = new Map<string, string>(
      this.previousAttendees.map((attendee: CalendarAttendee): [string, string] => [
        attendee.email,
        statusLabels.get(attendee.response) ?? '',
      ]),
    );
    this.showsRepeatEnd = computed<boolean>((): boolean => this.repeat() !== RepeatChoice.None);
    this.chosenSource = computed<CalendarSourceKind | undefined>(
      (): CalendarSourceKind | undefined =>
        data.calendars.find((item: CalendarSummary): boolean => item.id === this.calendarId())?.source,
    );
    this.hasAttendees = computed<boolean>((): boolean => this.attendees().length > 0);
    this.hasLink = computed<boolean>((): boolean => this.meetingUrl().trim() !== '');
    this.canPropose = this.isInvitation && !this.isReadOnly && calendar?.source === CalendarSourceKind.Microsoft;
    this.viewTimeZone = timeZone;
    this.proposalStart = startText;
    // A proposal reads both times on the start's clock, even for an event that ends in another zone.
    this.proposalEnd = isAllDay ? endText : wallTextOf(eventTimeRange(end, zone), zone);
    const formChanges: Signal<unknown> = toSignal<unknown>(this.form.valueChanges, { initialValue: undefined });
    this.typedTimes = computed<MeetingSpan | undefined>((): MeetingSpan | undefined => {
      formChanges();
      return this.spanAsTyped();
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
    this.moreReminders = signal<ReadonlyArray<number>>(event?.moreReminderMinutes ?? []);
    this.notesHtml = signal<string | undefined>(
      event?.notesHtml === undefined ? undefined : this.notesSafety.sanitize(event.notesHtml),
    );
    this.categories = signal<ReadonlyArray<string>>(event?.categories ?? []);
    this.eventColor = signal<CalendarColor | undefined>(event?.color);
    const chosenSource: Signal<CalendarSourceKind | undefined> = computed<CalendarSourceKind | undefined>(
      (): CalendarSourceKind | undefined =>
        data.calendars.find((item: CalendarSummary): boolean => item.id === this.calendarId())?.source,
    );
    this.keepsCategories = computed<boolean>((): boolean => keepsCategories(chosenSource()));
    this.eventColors = computed<ReadonlyArray<CalendarColor>>((): ReadonlyArray<CalendarColor> =>
      eventColorsFor(chosenSource()),
    );
    this.knownCategories = computed<ReadonlyArray<EventCategory>>(
      (): ReadonlyArray<EventCategory> =>
        data.calendars.find((item: CalendarSummary): boolean => item.id === this.calendarId())?.categories ?? [],
    );
    this.moreReminderLimit = computed<number>((): number =>
      moreReminderLimit(data.calendars.find((item: CalendarSummary): boolean => item.id === this.calendarId())?.source),
    );
    const reminderText: Signal<string> = toSignal(controls.reminder.valueChanges, {
      initialValue: controls.reminder.value,
    });
    this.hasReminder = computed<boolean>((): boolean => reminderText() !== '');
    const weekStart: Weekday = data.settings.weekStart;
    this.weekStart = weekStart;
    this.builderStart = computed<CivilDate>((): CivilDate => parseCivilDate(startDateValue()) ?? startDate);
    this.repeatSentence = computed<string>((): string => {
      const date: CivilDate = this.builderStart();
      const value: RepeatBuilderValue = this.builderValue();
      const rule: RecurrenceRule | undefined = ruleForRepeat(
        RepeatChoice.Builder,
        date,
        value.end,
        this.isAllDay(),
        zone,
        weekStart,
        ruleForCustomRepeat(value.repeat, date, weekStart),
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
    const isEditable: boolean = !this.isReadOnly && !this.isInvitation;
    this.canChangeFiles = computed<boolean>(
      (): boolean =>
        isEditable &&
        this.chosenSource() === CalendarSourceKind.Microsoft &&
        (event === undefined || event.calendarId === this.calendarId()),
    );
    this.cannotAddFilesReason = computed<string | undefined>((): string | undefined =>
      isEditable && this.chosenSource() === CalendarSourceKind.Google
        ? 'Google Calendar only links files from Google Drive'
        : undefined,
    );
    const hasFiles: boolean = event?.attachments !== undefined || event?.hasAttachments === true;
    this.showsAttachments = computed<boolean>(
      (): boolean =>
        hasFiles ||
        this.canChangeFiles() ||
        this.cannotAddFilesReason() !== undefined ||
        this.pendingFiles().length > 0,
    );
    // Files added and then left in a window closed without saving are let go at once.
    destroyRef.onDestroy((): void => {
      if (!this.isSaved) {
        // Nothing waits for it: the window is already gone.
        void this.releaseFiles();
      }
    });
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

  /** Moves the meeting to a time the scheduling view chose, on the event's own clock. */
  protected moveTo(times: ProposedTime): void {
    const zone: string = isTimeZone(this.form.controls.timeZone.value)
      ? this.form.controls.timeZone.value
      : this.data.timeZone;
    const endZone: string = this.endZoneOf(this.form.controls.endTimeZone.value, zone);
    const start: WallText = wallTextOf(Date.parse(times.start), zone);
    const end: WallText = wallTextOf(Date.parse(times.end), endZone);
    this.form.patchValue({ startDate: start.date, startTime: start.time, endDate: end.date, endTime: end.time });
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

  protected async join(): Promise<void> {
    await this.bridge.app.openExternal({ url: this.meetingUrl() });
  }

  protected answer(response: InvitationResponse): void {
    const event: CalendarEvent | undefined = this.event;
    if (event === undefined) {
      return;
    }
    const reply: InvitationReply | undefined = this.reply();
    if (reply?.isProposalInvalid() === true) {
      this.error.set('The new time must end after it starts.');
      return;
    }
    // Outlook takes a new time only with Maybe or Decline.
    const proposal: ProposedTime | undefined = response === InvitationResponse.Accept ? undefined : reply?.proposal();
    const comment: string = this.comment().trim();
    this.dialogRef.close({
      action: EventDialogAction.Respond,
      respond: {
        eventId: event.id,
        response,
        ...(comment === '' ? {} : { comment }),
        ...(proposal === undefined ? {} : { proposedStart: proposal.start, proposedEnd: proposal.end }),
      },
    });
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
    if (this.picker()?.commit() === false) {
      return;
    }
    const draft: EventDraft | undefined = this.draft();
    if (draft === undefined) {
      return;
    }
    const scope: EditScope = this.scope();
    const added: ReadonlyArray<StagedEventFile> = this.pendingFiles();
    const removed: ReadonlyArray<EventAttachment> = this.removedFiles();
    const changesFiles: boolean = added.length > 0 || removed.length > 0;
    if (changesFiles && !this.canChangeFiles()) {
      this.error.set(
        'Files can be added only to Outlook events here. Remove the new files, or choose an Outlook calendar.',
      );
      return;
    }
    if (changesFiles && this.event?.isSeriesInstance === true && scope !== EditScope.Series) {
      this.error.set('In Outlook, files go on the whole series. Choose All events to add or remove files.');
      return;
    }
    // An Outlook or Google series sends its repeat only when the user changed it.
    const repeatChanged: boolean | undefined =
      this.event?.isSeriesInstance === true && this.data.seriesRule !== undefined && scope === EditScope.Series
        ? !sameRecurrenceRule(draft.recurrence, this.data.seriesRule)
        : undefined;
    this.isSaved = true;
    this.dialogRef.close({
      action: EventDialogAction.Save,
      save: {
        eventId: this.event?.id,
        scope,
        occurrenceStart: scope === EditScope.Series ? undefined : this.data.occurrence?.occurrenceStart,
        draft: repeatChanged === false ? { ...draft, recurrence: undefined } : draft,
        repeatChanged,
        ...(changesFiles
          ? {
              attachments: {
                add: added.map((file: StagedEventFile): StagedEventFileId => file.id),
                remove: removed,
              },
            }
          : {}),
      },
    });
  }

  private async releaseFiles(): Promise<void> {
    const ids: ReadonlyArray<StagedEventFileId> = this.pendingFiles().map(
      (file: StagedEventFile): StagedEventFileId => file.id,
    );
    if (ids.length === 0) {
      return;
    }
    try {
      await this.bridge.calendar.releaseStagedFiles({ ids });
    } catch {
      // The main process lets go of them within a day anyway.
    }
  }

  private spanAsTyped(): MeetingSpan | undefined {
    const value: ReturnType<FormGroup<EventFormControls>['getRawValue']> = this.form.getRawValue();
    if (value.isAllDay) {
      return undefined;
    }
    const zone: string = isTimeZone(value.timeZone) ? value.timeZone : this.data.timeZone;
    const start: number | undefined = instantOfWallText({ date: value.startDate, time: value.startTime }, zone);
    const end: number | undefined = instantOfWallText(
      { date: value.endDate, time: value.endTime },
      this.endZoneOf(value.endTimeZone, zone),
    );
    return start === undefined || end === undefined || end <= start ? undefined : { start, end };
  }

  /** The zone the end is typed in: its own, or the start's when it has none. */
  private endZoneOf(endTimeZone: string, startZone: string): string {
    return isTimeZone(endTimeZone) ? endTimeZone : startZone;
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
      const endInstant: number | undefined = instantOfWallText(
        { date: value.endDate, time: value.endTime },
        this.endZoneOf(value.endTimeZone, zone),
      );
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
    const builder: RepeatBuilderValue = this.builderValue();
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
      endTimeZone: value.isAllDay
        ? undefined
        : this.endZoneOf(value.endTimeZone, zone) === zone
          ? undefined
          : value.endTimeZone,
      recurrence: this.canRepeat
        ? ruleForRepeat(
            repeatChoice,
            seriesStart,
            builder.end,
            value.isAllDay,
            zone,
            this.data.settings.weekStart,
            repeatChoice === RepeatChoice.Builder
              ? ruleForCustomRepeat(builder.repeat, seriesStart, this.data.settings.weekStart)
              : this.customRule,
          )
        : undefined,
      attendees: this.attendees(),
      ...this.reminderLeads(value.reminder),
      notesHtml: formattedNotesOf(this.notesHtml()),
      categories: this.categories().length === 0 ? undefined : this.categories(),
      color: this.eventColor(),
      showAs: enumMemberOf(Object.values(ShowAs), value.showAs),
      isPrivate: value.isPrivate ? true : this.event?.isPrivate === undefined ? undefined : false,
      ...this.meetingFields(url),
    };
  }

  /** Asks for a Teams or Meet call, and names who sends a meeting on Orbit's own calendar. */
  private meetingFields(url: string): Pick<EventDraft, 'addVideoCall' | 'organizerAccountId'> {
    const source: CalendarSourceKind | undefined = this.chosenSource();
    const wantsCall: boolean =
      this.addVideoCall() &&
      url === '' &&
      (source === CalendarSourceKind.Microsoft || source === CalendarSourceKind.Google);
    const sender: string = this.organizerAccountId();
    const sendsOwn: boolean = source === CalendarSourceKind.Local && this.attendees().length > 0 && sender !== '';
    return {
      ...(wantsCall ? { addVideoCall: true } : {}),
      ...(sendsOwn ? { organizerAccountId: sender } : {}),
    };
  }

  /** Starts formatting plain notes: each line a paragraph. */
  protected formatNotes(): void {
    this.notesHtml.set(this.notesSafety.fromText(this.form.controls.notes.value));
  }

  /** Drops the formatting, keeping the words and the addresses of links. */
  protected plainNotes(): void {
    this.form.controls.notes.setValue(plainTextOfHtml(this.notesHtml() ?? ''));
    this.notesHtml.set(undefined);
  }

  /** Keeps the formatted notes, and their text for search and the email link. */
  protected notesChanged(html: string): void {
    this.notesHtml.set(html);
    this.form.controls.notes.setValue(plainTextOfHtml(html));
  }

  /** The first reminder and those beyond it that the chosen calendar keeps. */
  private reminderLeads(first: string): ReminderLeads {
    if (first === '') {
      return { reminderMinutes: undefined };
    }
    return reminderLeadsOf([Number(first), ...this.moreReminders().slice(0, this.moreReminderLimit())]);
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
