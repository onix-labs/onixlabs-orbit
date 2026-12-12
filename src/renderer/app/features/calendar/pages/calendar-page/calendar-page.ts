import type { DialogRef } from '@angular/cdk/dialog';
import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  Inject,
  type OnInit,
  type Signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Icon } from '@pebble/components/icon/icon';
import { Notice } from '@pebble/components/notice/notice';
import { Intent } from '@pebble/core/intent';
import { PebbleConfirm } from '@pebble/services/pebble-confirm';
import { PebbleDialog } from '@pebble/services/pebble-dialog';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import type { AttendeeDraft } from '@shared/calendar/models/attendee-draft';
import type { CalendarAttendee } from '@shared/calendar/models/calendar-attendee';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarSettings } from '@shared/calendar/models/calendar-settings';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import type { CalendarSyncStatus } from '@shared/calendar/models/calendar-sync-status';
import { CalendarViewKind } from '@shared/calendar/models/calendar-view-kind';
import { EditScope } from '@shared/calendar/models/edit-scope';
import type { CalendarId } from '@shared/calendar/models/calendar-id';
import type { ReminderItem } from '@shared/calendar/models/reminder-item';
import type { UnsentChange } from '@shared/calendar/models/unsent-change';
import { civilDateOf } from '@shared/calendar/time/civil-date-of';
import { parseCivilDate } from '@shared/calendar/time/parse-civil-date';
import type { ExportResult } from '@shared/calendar/requests/export-result';
import type { ResolveUnsentRequest } from '@shared/calendar/requests/resolve-unsent-request';
import type { ImportResult } from '@shared/calendar/requests/import-result';
import type { RespondResult } from '@shared/calendar/requests/respond-result';
import type { SearchEventsResult } from '@shared/calendar/requests/search-events-result';
import { addDays } from '@shared/calendar/time/add-days';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { formatCivilDate } from '@shared/calendar/time/format-civil-date';
import { instantFromZoned } from '@shared/calendar/time/instant-from-zoned';
import type { Weekday } from '@shared/calendar/time/weekday';
import { wallMinute } from '../../layout/wall-minute';
import { firstValueFrom } from 'rxjs';

import { AddCalendarDialog } from '../../components/add-calendar-dialog/add-calendar-dialog';
import type { AddCalendarData } from '../../components/add-calendar-dialog/add-calendar-data';
import { AddCalendarMode } from '../../components/add-calendar-dialog/add-calendar-mode';
import type { AddCalendarResult } from '../../components/add-calendar-dialog/add-calendar-result';
import { AgendaList } from '../../components/agenda-list/agenda-list';
import { CalendarList } from '../../components/calendar-list/calendar-list';
import { CalendarToolbar } from '../../components/calendar-toolbar/calendar-toolbar';
import { EditCalendarDialog } from '../../components/edit-calendar-dialog/edit-calendar-dialog';
import type { EditCalendarResult } from '../../components/edit-calendar-dialog/edit-calendar-result';
import { EventDialog } from '../../components/event-dialog/event-dialog';
import { EventDialogAction } from '../../components/event-dialog/event-dialog-action';
import type { EventDialogData } from '../../components/event-dialog/event-dialog-data';
import type { EventDialogResult } from '../../components/event-dialog/event-dialog-result';
import type { InvitationAnswer } from '../../components/invitation-list/invitation-answer';
import { InvitationList } from '../../components/invitation-list/invitation-list';
import { MiniMonth } from '../../components/mini-month/mini-month';
import { MonthGrid } from '../../components/month-grid/month-grid';
import { SettingsDialog } from '../../components/settings-dialog/settings-dialog';
import type { SettingsDialogData } from '../../components/settings-dialog/settings-dialog-data';
import { TimeGrid } from '../../components/time-grid/time-grid';
import { ReminderList } from '../../components/reminder-list/reminder-list';
import { SearchResults } from '../../components/search-results/search-results';
import { occurrenceDay } from '../../layout/occurrence-day';
import { CalendarSearch } from '../../services/calendar-search';
import { UnsentChanges } from '../../components/unsent-changes/unsent-changes';
import { YearGrid } from '../../components/year-grid/year-grid';
import type { TimeGridMove } from '../../components/time-grid/time-grid-move';
import type { TimeGridSelection } from '../../components/time-grid/time-grid-selection';
import { listenForNewItem } from '../../../../shared/parts/listen-for-new-item';
import { CalendarViewStore } from '../../services/calendar-view-store';
import { viewShortcuts } from './calendar-shortcut';
import { isTypingTarget } from './is-typing-target';

const tick: number = 30_000;

/**
 * The calendar: a mini month, the calendar list and invitations beside the chosen view (day, work
 * week, week, month, agenda or year), with keyboard shortcuts (T for today, arrows to move, D, X,
 * W, M, A and Y for the views, N for a new event, / to search).
 */
@Component({
  selector: 'app-calendar-page',
  imports: [
    AgendaList,
    Button,
    CalendarList,
    CalendarToolbar,
    Icon,
    InvitationList,
    MiniMonth,
    MonthGrid,
    Notice,
    TimeGrid,
    UnsentChanges,
    ReminderList,
    SearchResults,
    YearGrid,
  ],
  templateUrl: './calendar-page.html',
  styleUrl: './calendar-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown)': 'onKey($event)' },
})
export class CalendarPage implements OnInit {
  protected readonly views: typeof CalendarViewKind = CalendarViewKind;
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly danger: Intent = Intent.Danger;
  protected readonly info: Intent = Intent.Info;
  protected readonly calendars: Signal<ReadonlyArray<CalendarSummary>>;
  protected readonly occurrences: Signal<ReadonlyArray<CalendarOccurrence>>;
  protected readonly invitations: Signal<ReadonlyArray<CalendarOccurrence>>;
  protected readonly view: Signal<CalendarViewKind>;
  protected readonly days: Signal<ReadonlyArray<CivilDate>>;
  protected readonly focus: Signal<CivilDate>;
  protected readonly today: Signal<CivilDate>;
  protected readonly now: Signal<number>;
  protected readonly title: Signal<string>;
  protected readonly timeZone: Signal<string>;
  protected readonly settings: Signal<CalendarSettings>;
  protected readonly error: Signal<string | undefined>;
  protected readonly weekStart: Signal<Weekday>;
  protected readonly startMinute: Signal<number | undefined>;
  protected readonly isSyncing: Signal<boolean>;
  protected readonly statusLine: Signal<string>;
  protected readonly accountsNotice: Signal<string>;
  protected readonly unsent: Signal<ReadonlyArray<UnsentChange>>;
  protected readonly isLoadingRange: Signal<boolean>;
  protected readonly reminders: Signal<ReadonlyArray<ReminderItem>>;
  protected readonly searchQuery: Signal<string>;
  protected readonly searchResult: Signal<SearchEventsResult>;
  protected readonly isSearching: Signal<boolean>;
  protected readonly isSearchActive: Signal<boolean>;
  protected readonly searchError: Signal<string | undefined>;

  private readonly toolbar: Signal<CalendarToolbar> = viewChild.required(CalendarToolbar);

  public constructor(
    private readonly store: CalendarViewStore,
    private readonly searcher: CalendarSearch,
    private readonly dialogs: PebbleDialog,
    private readonly confirm: PebbleConfirm,
    private readonly toasts: PebbleToasts,
    @Inject(DOCUMENT) private readonly document: Document,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly destroyRef: DestroyRef,
  ) {
    this.calendars = store.calendars;
    this.occurrences = store.visibleOccurrences;
    this.invitations = store.invitations;
    this.view = store.view;
    this.days = store.days;
    this.focus = store.focus;
    this.today = store.today;
    this.now = store.now;
    this.title = store.title;
    this.timeZone = store.timeZone;
    this.settings = store.settings;
    this.error = store.error;
    this.unsent = store.unsent;
    this.isLoadingRange = store.isLoadingRange;
    this.reminders = store.reminders;
    this.searchQuery = searcher.query;
    this.searchResult = searcher.result;
    this.isSearching = searcher.isSearching;
    this.isSearchActive = searcher.isActive;
    this.searchError = searcher.error;
    this.weekStart = computed<Weekday>((): Weekday => store.settings().weekStart);
    this.startMinute = computed<number | undefined>((): number | undefined => {
      const hour: number | undefined = store.settings().startHour;
      return hour === undefined ? undefined : hour * 60;
    });
    this.isSyncing = computed<boolean>((): boolean => store.status()?.isSyncing === true);
    this.statusLine = computed<string>((): string => {
      const status: CalendarSyncStatus | undefined = store.status();
      if (status?.message !== undefined) {
        return status.message;
      }
      if (status?.lastSyncedAt === undefined || status.connectedAccounts === 0) {
        return '';
      }
      return `Synced at ${new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(Date.parse(status.lastSyncedAt))}`;
    });
    this.accountsNotice = computed<string>((): string => {
      const status: CalendarSyncStatus | undefined = store.status();
      if (status === undefined) {
        return '';
      }
      return !status.accountsAvailable || status.connectedAccounts === 0
        ? 'Connect Microsoft, Google or iCloud in Settings › Accounts to see those calendars here.'
        : '';
    });
    const timer: ReturnType<typeof setInterval> = setInterval((): void => {
      store.tick();
    }, tick);
    destroyRef.onDestroy((): void => {
      clearInterval(timer);
    });
  }

  // File › New (⌘N) brings the user here with `new=1`.
  public ngOnInit(): void {
    void this.store.start();
    listenForNewItem(this.route, this.router, this.destroyRef, (): void => {
      void this.newEvent();
    });
  }

  protected onKey(event: KeyboardEvent): void {
    if (event.metaKey || event.ctrlKey || event.altKey || isTypingTarget(event.target)) {
      return;
    }
    const key: string = event.key.toLowerCase();
    const view: CalendarViewKind | undefined = viewShortcuts.get(key);
    if (key === '/') {
      this.toolbar().focusSearch();
    } else if (view !== undefined) {
      this.store.setView(view);
    } else if (key === 't') {
      this.store.goToday();
    } else if (key === 'arrowleft' || key === 'arrowup') {
      this.store.step(-1);
    } else if (key === 'arrowright' || key === 'arrowdown') {
      this.store.step(1);
    } else if (key === 'n') {
      void this.newEvent();
    } else {
      return;
    }
    event.preventDefault();
  }

  protected search(text: string): void {
    this.searcher.search(text);
  }

  /** Goes to the result's day and opens it; the search steps aside so the day shows. */
  protected async openSearchResult(occurrence: CalendarOccurrence): Promise<void> {
    this.searcher.clear();
    this.store.goTo(occurrenceDay(occurrence.start, this.timeZone()));
    this.store.setView(CalendarViewKind.Day);
    await this.openOccurrence(occurrence);
  }

  protected setView(view: CalendarViewKind): void {
    this.store.setView(view);
  }

  protected goToday(): void {
    this.store.goToday();
  }

  protected step(direction: number): void {
    this.store.step(direction);
  }

  protected goTo(date: CivilDate): void {
    this.store.goTo(date);
  }

  protected openDay(date: CivilDate): void {
    this.store.goTo(date);
    this.store.setView(CalendarViewKind.Day);
  }

  protected openMonth(date: CivilDate): void {
    this.store.goTo(date);
    this.store.setView(CalendarViewKind.Month);
  }

  protected async syncNow(): Promise<void> {
    await this.store.syncNow();
  }

  protected async print(): Promise<void> {
    await this.store.print();
  }

  protected async savePdf(): Promise<void> {
    const fileName: string | undefined = await this.store.savePdf();
    if (fileName !== undefined) {
      this.toasts.show(`Saved ${fileName}`, Intent.Success);
    }
  }

  protected async snoozeReminder(reminder: ReminderItem): Promise<void> {
    await this.store.snoozeReminder(reminder, 15);
  }

  protected async dismissReminder(reminder: ReminderItem): Promise<void> {
    await this.store.dismissReminder(reminder);
  }

  /** Goes to the reminder's day, where its event is. */
  protected openReminder(reminder: ReminderItem): void {
    const date: CivilDate =
      (/^\d{4}-\d{2}-\d{2}$/.test(reminder.start) ? parseCivilDate(reminder.start) : undefined) ??
      civilDateOf(Date.parse(reminder.start), this.timeZone());
    this.store.goTo(date);
    this.store.setView(CalendarViewKind.Day);
  }

  protected async joinReminder(reminder: ReminderItem): Promise<void> {
    await this.store.openLink(reminder.onlineMeetingUrl);
  }

  protected async resolveUnsent(request: ResolveUnsentRequest): Promise<void> {
    await this.store.resolveUnsent(request);
  }

  protected dismissError(): void {
    this.store.dismissError();
  }

  protected async toggle(calendar: CalendarSummary): Promise<void> {
    await this.store.toggleCalendar(calendar);
  }

  /** A new event at the next hour on the focused day, or as the user dragged it out. */
  protected async newEvent(selection?: TimeGridSelection): Promise<void> {
    const zone: string = this.timeZone();
    let start: string;
    let end: string;
    let isAllDay: boolean = false;
    if (selection === undefined) {
      const hour: number = Math.min(23, Math.floor(wallMinute(this.now(), zone) / 60) + 1);
      const from: number = instantFromZoned({ ...this.focus(), hour, minute: 0, second: 0 }, zone);
      start = new Date(from).toISOString();
      end = new Date(from + 3_600_000).toISOString();
    } else {
      ({ start, end, isAllDay } = selection);
    }
    await this.openDialog({ start, end, isAllDay });
  }

  protected async newEventOn(date: CivilDate): Promise<void> {
    await this.openDialog({ start: formatCivilDate(date), end: formatCivilDate(addDays(date, 1)), isAllDay: true });
  }

  protected async openOccurrence(occurrence: CalendarOccurrence): Promise<void> {
    let event: CalendarEvent;
    try {
      event = await this.store.getEvent(occurrence.eventId);
    } catch {
      this.toasts.show('That event is no longer in your calendar.', Intent.Warning);
      return;
    }
    await this.openDialog({
      start: occurrence.start,
      end: occurrence.end,
      isAllDay: occurrence.isAllDay,
      event,
      occurrence,
      seriesRule: event.isSeriesInstance && !event.isInvitation ? await this.store.getSeriesRule(event.id) : undefined,
    });
  }

  protected async moved(change: TimeGridMove): Promise<void> {
    const { occurrence } = change;
    let event: CalendarEvent;
    try {
      event = await this.store.getEvent(occurrence.eventId);
    } catch {
      return;
    }
    const isOccurrence: boolean = occurrence.isRecurring;
    const saved: boolean = await this.store.save({
      eventId: event.id,
      // Dragging moves the one occurrence the user grabbed, never the whole series.
      scope: isOccurrence ? EditScope.Occurrence : EditScope.Series,
      occurrenceStart: isOccurrence ? occurrence.occurrenceStart : undefined,
      draft: {
        calendarId: event.calendarId,
        title: event.title,
        location: event.location,
        notes: event.notes,
        onlineMeetingUrl: event.onlineMeetingUrl,
        isAllDay: false,
        start: change.start,
        end: change.end,
        timeZone: event.timeZone,
        recurrence: event.recurrence,
        // The draft carries who is invited, not how they answered.
        attendees: event.attendees.map((attendee: CalendarAttendee): AttendeeDraft => ({
          email: attendee.email,
          name: attendee.name,
          isOptional: attendee.isOptional,
        })),
        reminderMinutes: event.reminderMinutes,
      },
    });
    if (saved) {
      this.toasts.show(`Moved ${event.title}`, Intent.Success);
    }
  }

  protected async answer(answer: InvitationAnswer): Promise<void> {
    const result: RespondResult | undefined = await this.store.respond({
      eventId: answer.occurrence.eventId,
      response: answer.response,
    });
    this.announceAnswer(result);
  }

  protected async addCalendar(): Promise<void> {
    const ref: DialogRef<AddCalendarResult, AddCalendarDialog> = this.dialogs.open<
      AddCalendarResult,
      AddCalendarData,
      AddCalendarDialog
    >(AddCalendarDialog, { data: { calendars: this.calendars() }, label: 'Add a calendar' });
    const result: AddCalendarResult | undefined = await firstValueFrom(ref.closed);
    if (result === undefined) {
      return;
    }
    switch (result.mode) {
      case AddCalendarMode.Create:
        if (await this.store.createCalendar(result.name, result.color)) {
          this.toasts.show(`Added ${result.name}`, Intent.Success);
        }
        return;
      // The dialog turns a country's holidays into a subscription to its published calendar.
      case AddCalendarMode.Holidays:
      case AddCalendarMode.Subscribe:
        if (await this.store.subscribe({ url: result.url, name: result.name, color: result.color })) {
          this.toasts.show(`Subscribed to ${result.name === '' ? 'the calendar' : result.name}`, Intent.Success);
        }
        return;
      case AddCalendarMode.Import:
        await this.importInto(result.calendarId, result.text);
        return;
    }
  }

  protected async editCalendar(calendar: CalendarSummary): Promise<void> {
    const ref: DialogRef<EditCalendarResult, EditCalendarDialog> = this.dialogs.open<
      EditCalendarResult,
      CalendarSummary,
      EditCalendarDialog
    >(EditCalendarDialog, { data: calendar, label: `Rename or recolour ${calendar.name}` });
    const result: EditCalendarResult | undefined = await firstValueFrom(ref.closed);
    if (result !== undefined) {
      await this.store.restyleCalendar(calendar, result.name, result.color);
    }
  }

  protected async exportCalendar(calendar: CalendarSummary): Promise<void> {
    const result: ExportResult | undefined = await this.store.exportIcs(calendar.id);
    if (result === undefined) {
      return;
    }
    const url: string = URL.createObjectURL(new Blob([result.text], { type: 'text/calendar' }));
    const link: HTMLAnchorElement = this.document.createElement('a');
    link.href = url;
    link.download = result.fileName;
    link.click();
    URL.revokeObjectURL(url);
  }

  protected async removeCalendar(calendar: CalendarSummary): Promise<void> {
    const isSubscription: boolean = calendar.source === CalendarSourceKind.Subscribed;
    const confirmed: boolean = await this.confirm.ask({
      heading: isSubscription ? `Unsubscribe from ${calendar.name}?` : `Delete ${calendar.name}?`,
      message: isSubscription
        ? 'Its events leave your calendar. You can subscribe again later.'
        : 'Its events are deleted from this computer and cannot be recovered. Export it first to keep a copy.',
      confirmLabel: isSubscription ? 'Unsubscribe' : 'Delete',
      destructive: true,
    });
    if (confirmed && (await this.store.removeCalendar(calendar))) {
      this.toasts.show(`Removed ${calendar.name}`, Intent.Neutral);
    }
  }

  protected async openSettings(): Promise<void> {
    const ref: DialogRef<CalendarSettings, SettingsDialog> = this.dialogs.open<
      CalendarSettings,
      SettingsDialogData,
      SettingsDialog
    >(SettingsDialog, {
      data: { settings: this.settings(), calendars: this.calendars(), status: this.store.status() },
      label: 'Calendar settings',
      width: '36rem',
    });
    const settings: CalendarSettings | undefined = await firstValueFrom(ref.closed);
    if (settings !== undefined && (await this.store.updateSettings(settings))) {
      this.toasts.show('Calendar settings saved', Intent.Success);
    }
  }

  private async importInto(calendarId: CalendarId | undefined, text: string): Promise<void> {
    if (calendarId === undefined) {
      return;
    }
    const imported: ImportResult | undefined = await this.store.importIcs(calendarId, text);
    if (imported !== undefined) {
      const count: number = imported.added + imported.updated;
      this.toasts.show(`Imported ${String(count)} event${count === 1 ? '' : 's'}`, Intent.Success);
    }
  }

  private async openDialog(
    details: Pick<EventDialogData, 'start' | 'end' | 'isAllDay' | 'event' | 'occurrence' | 'seriesRule'>,
  ): Promise<void> {
    const defaultCalendarId: CalendarId | undefined =
      this.settings().defaultCalendarId ??
      this.store
        .writableCalendars()
        .find((calendar: CalendarSummary): boolean => calendar.source === CalendarSourceKind.Local)?.id ??
      this.store.writableCalendars()[0]?.id;
    if (defaultCalendarId === undefined) {
      this.toasts.show('Add a calendar first.', Intent.Warning);
      return;
    }
    const ref: DialogRef<EventDialogResult, EventDialog> = this.dialogs.open<
      EventDialogResult,
      EventDialogData,
      EventDialog
    >(EventDialog, {
      data: {
        ...details,
        calendars: this.calendars(),
        settings: this.settings(),
        timeZone: this.timeZone(),
        defaultCalendarId,
      },
      label: details.event === undefined ? 'New event' : details.event.title,
      width: '40rem',
    });
    const result: EventDialogResult | undefined = await firstValueFrom(ref.closed);
    if (result === undefined) {
      return;
    }
    switch (result.action) {
      case EventDialogAction.Save:
        if (result.save !== undefined && (await this.store.save(result.save))) {
          this.toasts.show(result.save.eventId === undefined ? 'Event added' : 'Event saved', Intent.Success);
        }
        return;
      case EventDialogAction.Delete:
        if (result.remove !== undefined && (await this.store.remove(result.remove))) {
          this.toasts.show('Event deleted', Intent.Neutral);
        }
        return;
      case EventDialogAction.Respond:
        if (result.respond !== undefined) {
          this.announceAnswer(await this.store.respond(result.respond));
        }
        return;
    }
  }

  private announceAnswer(result: RespondResult | undefined): void {
    if (result === undefined) {
      return;
    }
    // An invitation kept only in Orbit has nobody to tell the organiser; say so rather than imply it was sent.
    this.toasts.show(
      result.replyIcs === undefined
        ? 'Answer sent to the organiser'
        : 'Answer saved. Reply from Mail to tell the organiser.',
      Intent.Success,
    );
  }
}
