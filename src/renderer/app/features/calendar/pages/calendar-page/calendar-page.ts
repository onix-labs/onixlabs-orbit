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
  signal,
  viewChild,
  type WritableSignal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, type ParamMap, Router } from '@angular/router';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Icon } from '@pebble/components/icon/icon';
import { Notice } from '@pebble/components/notice/notice';
import { Intent } from '@pebble/core/intent';
import { PebbleConfirm } from '@pebble/services/pebble-confirm';
import { PebbleDialog } from '@pebble/services/pebble-dialog';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import type { AttachedItem } from '@shared/ai/attached-item';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarSettings } from '@shared/calendar/models/calendar-settings';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import type { CalendarSyncStatus } from '@shared/calendar/models/calendar-sync-status';
import type { CalendarTodo } from '@shared/calendar/models/calendar-todo';
import { CalendarViewKind } from '@shared/calendar/models/calendar-view-kind';
import { EditScope } from '@shared/calendar/models/edit-scope';
import type { CalendarId } from '@shared/calendar/models/calendar-id';
import type { ReminderItem } from '@shared/calendar/models/reminder-item';
import type { UnsentChange } from '@shared/calendar/models/unsent-change';
import { civilDateOf } from '@shared/calendar/time/civil-date-of';
import { parseCivilDate } from '@shared/calendar/time/parse-civil-date';
import type { EventDraft } from '@shared/calendar/models/event-draft';
import type { DeleteEventRequest } from '@shared/calendar/requests/delete-event-request';
import type { ExportResult } from '@shared/calendar/requests/export-result';
import type { SaveEventRequest } from '@shared/calendar/requests/save-event-request';
import type { ResolveUnsentRequest } from '@shared/calendar/requests/resolve-unsent-request';
import type { ImportResult } from '@shared/calendar/requests/import-result';
import type { RespondResult } from '@shared/calendar/requests/respond-result';
import type { SearchEventsResult } from '@shared/calendar/requests/search-events-result';
import { addDays } from '@shared/calendar/time/add-days';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { formatCivilDate } from '@shared/calendar/time/format-civil-date';
import { instantFromZoned } from '@shared/calendar/time/instant-from-zoned';
import type { Weekday } from '@shared/calendar/time/weekday';
import { PopupPlacement } from '@shared/popups/popup-placement';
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
import type { EventPrefill } from '../../components/event-dialog/event-prefill';
import type { EventDialogResult } from '../../components/event-dialog/event-dialog-result';
import { NotifyAttendeesAnswer } from '../../components/notify-attendees-dialog/notify-attendees-answer';
import type { NotifyAttendeesData } from '../../components/notify-attendees-dialog/notify-attendees-data';
import { NotifyAttendeesDialog } from '../../components/notify-attendees-dialog/notify-attendees-dialog';
import type { NotifyChange } from '../../components/notify-attendees-dialog/notify-change';
import { notifyQuestionOf } from '../../components/notify-attendees-dialog/notify-question-of';
import type { InvitationAnswer } from '../../components/invitation-list/invitation-answer';
import { InvitationList } from '../../components/invitation-list/invitation-list';
import { MiniMonth } from '../../components/mini-month/mini-month';
import { MonthGrid } from '../../components/month-grid/month-grid';
import { SettingsDialog } from '../../components/settings-dialog/settings-dialog';
import type { SettingsDialogData } from '../../components/settings-dialog/settings-dialog-data';
import { TimeGrid } from '../../components/time-grid/time-grid';
import type { TodoMove } from '../../layout/todo-move';
import { ReminderList } from '../../components/reminder-list/reminder-list';
import { SearchResults } from '../../components/search-results/search-results';
import { occurrenceDay } from '../../layout/occurrence-day';
import { CalendarSearch } from '../../services/calendar-search';
import { UnsentChanges } from '../../components/unsent-changes/unsent-changes';
import type { EventTimes } from '../../editing/event-times';
import type { OccurrenceMove } from '../../editing/occurrence-move';
import { YearGrid } from '../../components/year-grid/year-grid';
import type { TimeGridSelection } from '../../components/time-grid/time-grid-selection';
import { listenForNewItem } from '../../../../shared/parts/listen-for-new-item';
import { CalendarViewStore } from '../../services/calendar-view-store';
import { attachedEvent } from '../../editing/attached-event';
import { buildEventMenu } from '../../editing/build-event-menu';
import { calendarItemPrefix } from '../../editing/calendar-item-prefix';
import { describeOccurrence } from '../../editing/describe-occurrence';
import { draftOfEvent } from '../../editing/draft-of-event';
import { EventMenuItem } from '../../editing/event-menu-item';
import { isSingleEvent } from '../../editing/is-single-event';
import { isKeptWhole } from '../../editing/is-kept-whole';
import { saveUndoRefusal } from '../../editing/save-undo-refusal';
import { deleteUndoRefusal } from '../../editing/delete-undo-refusal';
import type { CalendarHistoryEntry } from '../../editing/calendar-history-entry';
import { CalendarStepKind } from '../../editing/calendar-step-kind';
import { quickAddDraft } from '../../editing/quick-add-draft';
import { QuickAdd } from '../../components/quick-add/quick-add';
import { occurrenceKey } from '../../editing/occurrence-key';
import type { OccurrenceMenuRequest } from '../../editing/occurrence-menu-request';
import { viewShortcuts } from './calendar-shortcut';
import { eventPrefillOf } from './event-prefill-of';
import { isTypingTarget } from './is-typing-target';

const tick: number = 30_000;

/**
 * The calendar: a mini month, the calendar list and invitations beside the chosen view (day, work
 * week, week, month, agenda or year), with keyboard shortcuts (T for today, arrows to move, D, X,
 * W, M, A and Y for the views, N for a new event, / to search). On an event, the arrows go to the
 * one before or after, Return opens it, and Delete or Backspace deletes it; right-clicking it offers
 * a menu.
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
    QuickAdd,
    TimeGrid,
    UnsentChanges,
    ReminderList,
    SearchResults,
    YearGrid,
  ],
  templateUrl: './calendar-page.html',
  styleUrl: './calendar-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown)': 'onKey($event)', '(focusin)': 'lookAt($event)' },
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
  protected readonly todos: Signal<ReadonlyArray<CalendarTodo>>;
  protected readonly showsTodos: Signal<boolean>;
  protected readonly searchQuery: Signal<string>;
  protected readonly searchResult: Signal<SearchEventsResult>;
  protected readonly isSearching: Signal<boolean>;
  protected readonly isSearchingAccounts: Signal<boolean>;
  protected readonly isSearchActive: Signal<boolean>;
  protected readonly searchError: Signal<string | undefined>;
  /** The event being looked at, which the "Ask" button attaches, while it is still on screen. */
  protected readonly lookedAt: Signal<AttachedItem | undefined>;
  private readonly lookedAtOccurrence: WritableSignal<CalendarOccurrence | undefined> = signal<
    CalendarOccurrence | undefined
  >(undefined);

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
    this.todos = store.todos;
    this.showsTodos = store.showsTodos;
    this.searchQuery = searcher.query;
    this.searchResult = searcher.result;
    this.isSearching = searcher.isSearching;
    this.isSearchingAccounts = searcher.isSearchingAccounts;
    this.isSearchActive = searcher.isActive;
    this.searchError = searcher.error;
    this.lookedAt = computed<AttachedItem | undefined>((): AttachedItem | undefined => {
      const looked: CalendarOccurrence | undefined = this.lookedAtOccurrence();
      const key: string | undefined = looked === undefined ? undefined : occurrenceKey(looked);
      return attachedEvent(
        [...store.visibleOccurrences(), ...store.invitations()].find(
          (occurrence: CalendarOccurrence): boolean => occurrenceKey(occurrence) === key,
        ),
      );
    });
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
    const started: Promise<void> = this.store.start();
    // Back from To-dos, say: what is due may have changed there.
    void this.store.refreshTodos();
    listenForNewItem(this.route, this.router, this.destroyRef, (): void => {
      void this.newEvent();
    });
    // Mail's "New event from this message" brings the user here with `newEvent=1` and what the
    // event starts with; the query is cleared at once so the same request works again.
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params: ParamMap): void => {
      const prefill: EventPrefill | undefined = eventPrefillOf(params);
      if (prefill === undefined) {
        return;
      }
      void this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { newEvent: null, title: null, notes: null, attendee: null, attendeeName: null },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
      void this.newEventOnceStarted(started, prefill);
    });
  }

  protected onKey(event: KeyboardEvent): void {
    if (isTypingTarget(event.target)) {
      return;
    }
    if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 'z') {
      // Held here, the key never reaches Edit › Undo, which has nothing to undo outside a field.
      event.preventDefault();
      void (event.shiftKey ? this.redo() : this.undo());
      return;
    }
    if (event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }
    if (this.onEventKey(event)) {
      event.preventDefault();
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
    const isFromAccount: boolean = this.searcher.isFromAccount(occurrence);
    const day: CivilDate = occurrenceDay(occurrence.start, this.timeZone());
    this.searcher.clear();
    this.store.goTo(day);
    this.store.setView(CalendarViewKind.Day);
    if (!isFromAccount) {
      await this.openOccurrence(occurrence);
      return;
    }
    // Found on an account's server beyond the days kept here: its day is fetched, as going to any
    // such day does, and the event opens as any other, to read or change.
    const kept: CalendarOccurrence | undefined = await this.store.findKept(occurrence, day);
    if (kept === undefined) {
      this.toasts.show('Orbit could not fetch that event from your account.', Intent.Warning);
      return;
    }
    await this.openOccurrence(kept);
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

  protected async toggleTodos(): Promise<void> {
    await this.store.toggleTodos();
  }

  protected async completeTodo(todo: CalendarTodo): Promise<void> {
    if (await this.store.completeTodo(todo)) {
      this.toasts.show(`Completed “${todo.title}”`, Intent.Success);
    }
  }

  protected async moveTodo(move: TodoMove): Promise<void> {
    if (await this.store.moveTodo(move.todo, move.due)) {
      this.toasts.show(`Moved “${move.todo.title}”`, Intent.Success);
    }
  }

  // The event window needs the calendars, which the first visit is still fetching.
  private async newEventOnceStarted(started: Promise<void>, prefill: EventPrefill): Promise<void> {
    await started;
    await this.newEvent(undefined, prefill);
  }

  /** A new event at the next hour on the focused day, or as the user dragged it out. */
  protected async newEvent(selection?: TimeGridSelection, prefill?: EventPrefill): Promise<void> {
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
    await this.openDialog({ start, end, isAllDay, prefill });
  }

  protected async newEventOn(date: CivilDate): Promise<void> {
    await this.openDialog({ start: formatCivilDate(date), end: formatCivilDate(addDays(date, 1)), isAllDay: true });
  }

  /** Notes the event the keyboard moved to, so "Ask" knows which one the user is looking at. */
  protected lookAt(event: FocusEvent): void {
    const occurrence: CalendarOccurrence | undefined = this.occurrenceOf(this.occurrenceElementOf(event.target));
    if (occurrence !== undefined) {
      this.lookedAtOccurrence.set(occurrence);
    }
  }

  protected async openOccurrence(occurrence: CalendarOccurrence): Promise<void> {
    this.lookedAtOccurrence.set(occurrence);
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

  protected async moved(change: OccurrenceMove): Promise<void> {
    const { occurrence } = change;
    let event: CalendarEvent;
    try {
      event = await this.store.getEvent(occurrence.eventId);
    } catch {
      return;
    }
    const times: EventTimes = { start: change.start, end: change.end, isAllDay: occurrence.isAllDay };
    if (change.isCopy) {
      await this.copyTo(event, times);
      return;
    }
    const isOccurrence: boolean = occurrence.isRecurring;
    const request: SaveEventRequest = {
      eventId: event.id,
      // Dragging moves the one occurrence the user grabbed, never the whole series.
      scope: isOccurrence ? EditScope.Occurrence : EditScope.Series,
      occurrenceStart: isOccurrence ? occurrence.occurrenceStart : undefined,
      draft: draftOfEvent(event, times),
    };
    const label: string = `Move ${event.title}`;
    const saved: CalendarEvent | undefined = isKeptWhole(event)
      ? await this.store.changeSeries(request, label)
      : await this.store.changeEvent(request, draftOfEvent(event, occurrence), label);
    if (saved !== undefined) {
      this.showUndoable(`Moved ${event.title}`, Intent.Success);
    }
  }

  /** Adds the event a quick-add line describes, and shows its day. */
  protected async quickAdd(text: string): Promise<void> {
    const calendarId: CalendarId | undefined = this.defaultCalendarId();
    if (calendarId === undefined) {
      this.toasts.show('Add a calendar first.', Intent.Warning);
      return;
    }
    const draft: EventDraft | undefined = quickAddDraft(text, {
      now: new Date(this.now()),
      calendarId,
      timeZone: this.timeZone(),
      weekStart: this.weekStart(),
      reminderMinutes: this.settings().defaultReminderMinutes,
    });
    if (draft === undefined) {
      return;
    }
    if ((await this.store.createEvent({ scope: EditScope.Series, draft }, `Add ${draft.title}`)) === undefined) {
      return;
    }
    const day: CivilDate | undefined = draft.isAllDay
      ? parseCivilDate(draft.start)
      : civilDateOf(Date.parse(draft.start), this.timeZone());
    if (day !== undefined) {
      this.store.goTo(day);
    }
    this.showUndoable(`Added ${draft.title}`, Intent.Success);
  }

  protected async undo(): Promise<void> {
    const entry: CalendarHistoryEntry | undefined = await this.store.undo();
    if (entry?.undo.kind === CalendarStepKind.Refuse) {
      this.toasts.show(`Can’t undo ${entry.label}. ${entry.undo.reason ?? ''}`.trim(), Intent.Warning);
    } else if (entry !== undefined) {
      this.toasts.show(`Undone: ${entry.label}`, Intent.Neutral);
    }
  }

  protected async redo(): Promise<void> {
    const entry: CalendarHistoryEntry | undefined = await this.store.redo();
    if (entry !== undefined) {
      this.toasts.show(`Redone: ${entry.label}`, Intent.Neutral);
    }
  }

  protected async showEventMenu(request: OccurrenceMenuRequest): Promise<void> {
    const { occurrence } = request;
    const choice: string | undefined = await this.store.showMenu({
      anchor: { x: request.x, y: request.y, width: 0, height: 0 },
      placement: PopupPlacement.Pointer,
      label: occurrence.title,
      entries: buildEventMenu(occurrence, this.store.writableCalendars()),
    });
    if (choice?.startsWith(calendarItemPrefix) === true) {
      const calendar: CalendarSummary | undefined = this.store
        .writableCalendars()
        .find((item: CalendarSummary): boolean => `${calendarItemPrefix}${item.id}` === choice);
      if (calendar !== undefined) {
        await this.moveToCalendar(occurrence, calendar);
      }
      return;
    }
    switch (choice) {
      case EventMenuItem.Open:
        await this.openOccurrence(occurrence);
        return;
      case EventMenuItem.Duplicate:
        await this.duplicate(occurrence);
        return;
      case EventMenuItem.Copy:
        await this.copy(occurrence);
        return;
      case EventMenuItem.Delete:
        await this.deleteOccurrence(occurrence);
        return;
      default:
        return;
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
    >(AddCalendarDialog, { data: { calendars: this.calendars() }, label: 'Add a calendar', width: '40rem' });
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
      case AddCalendarMode.Birthdays: {
        const count: number | undefined = await this.store.addBirthdays(result.name, result.color, result.text);
        if (count !== undefined) {
          this.toasts.show(`Added ${String(count)} birthday${count === 1 ? '' : 's'}`, Intent.Success);
        }
        return;
      }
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
    details: Pick<EventDialogData, 'start' | 'end' | 'isAllDay' | 'event' | 'occurrence' | 'seriesRule' | 'prefill'>,
  ): Promise<void> {
    const defaultCalendarId: CalendarId | undefined = this.defaultCalendarId();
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
        if (result.save !== undefined) {
          const answer: NotifyAttendeesAnswer | undefined = await this.askToNotify(
            details.event,
            'save',
            result.save.draft.attendees.length,
          );
          if (answer !== undefined) {
            await this.saveFromDialog(
              { ...result.save, notifyAttendees: answer === NotifyAttendeesAnswer.Send },
              details.event,
              details.occurrence,
            );
          }
        }
        return;
      case EventDialogAction.Delete:
        if (result.remove !== undefined) {
          const answer: NotifyAttendeesAnswer | undefined = await this.askToNotify(details.event, 'delete', 0);
          if (answer !== undefined) {
            await this.deleteFromDialog(
              { ...result.remove, notifyAttendees: answer === NotifyAttendeesAnswer.Send },
              details.event,
            );
          }
        }
        return;
      case EventDialogAction.Respond:
        if (result.respond !== undefined) {
          this.announceAnswer(await this.store.respond(result.respond));
        }
        return;
    }
  }

  /**
   * Saves what the event window asked for, so that ⌘Z can take it back: a new event is deleted
   * again, and a change puts the event (or the one date) back as it was. A series Orbit keeps whole
   * is put back exactly, whatever part changed. An Outlook or Google series can't always be: see
   * {@link saveUndoRefusal}; then ⌘Z says why instead.
   */
  private async saveFromDialog(
    request: SaveEventRequest,
    event: CalendarEvent | undefined,
    occurrence: CalendarOccurrence | undefined,
  ): Promise<void> {
    if (request.eventId === undefined || event === undefined) {
      const title: string = request.draft.title === '' ? 'New event' : request.draft.title;
      if ((await this.store.createEvent(request, `Add ${title}`)) !== undefined) {
        this.showUndoable('Event added', Intent.Success);
      }
      return;
    }
    const label: string = `Change ${event.title}`;
    if (isKeptWhole(event)) {
      if ((await this.store.changeSeries(request, label)) !== undefined) {
        this.showUndoable('Event saved', Intent.Success);
      }
      return;
    }
    const times: EventTimes = request.scope === EditScope.Occurrence && occurrence !== undefined ? occurrence : event;
    const refusal: string | undefined =
      event.isSeriesInstance && !event.isInvitation
        ? saveUndoRefusal(request, times, event.calendarId, this.accountName(event))
        : undefined;
    if (refusal !== undefined) {
      if ((await this.store.saveEvent(request)) !== undefined) {
        this.store.refuseUndo(label, refusal);
        this.toasts.show('Event saved', Intent.Success);
      }
      return;
    }
    if ((await this.store.changeEvent(request, draftOfEvent(event, times), label)) !== undefined) {
      this.showUndoable('Event saved', Intent.Success);
    }
  }

  /**
   * Deletes what the event window asked: a single event is made again by ⌘Z, and a series Orbit
   * keeps whole is put back as it was. What is deleted from an Outlook or Google series can't be.
   */
  private async deleteFromDialog(request: DeleteEventRequest, event: CalendarEvent | undefined): Promise<void> {
    const label: string = `Delete ${event?.title ?? 'event'}`;
    if (event !== undefined && isKeptWhole(event)) {
      if (await this.store.deleteSeries(request, label)) {
        this.showUndoable('Event deleted', Intent.Neutral);
      }
      return;
    }
    const before: EventDraft | undefined =
      event === undefined || !isSingleEvent(event) ? undefined : draftOfEvent(event, event);
    if (await this.store.deleteEvent(request, before, label)) {
      if (before !== undefined) {
        this.showUndoable('Event deleted', Intent.Neutral);
        return;
      }
      this.store.refuseUndo(
        label,
        event?.isSeriesInstance === true
          ? deleteUndoRefusal(request.scope, this.accountName(event))
          : 'Orbit can’t bring back a deleted invitation.',
      );
      this.toasts.show('Event deleted', Intent.Neutral);
    }
  }

  /** What the user calls the account an event is in, for saying what it can't do. */
  private accountName(event: CalendarEvent): string {
    const source: CalendarSourceKind | undefined = this.calendars().find(
      (calendar: CalendarSummary): boolean => calendar.id === event.calendarId,
    )?.source;
    switch (source) {
      case CalendarSourceKind.Microsoft:
        return 'Outlook';
      case CalendarSourceKind.Google:
        return 'Google Calendar';
      default:
        return 'Your account';
    }
  }

  private showUndoable(message: string, intent: Intent): void {
    this.toasts.show(message, intent, {
      label: 'Undo',
      run: (): void => {
        void this.undo();
      },
    });
  }

  /**
   * The keys that act on the event the keyboard is on: the arrows go to the one before or after,
   * and Delete or Backspace deletes it. Return opens it, as a button does.
   * @returns Returns whether the key was used.
   */
  private onEventKey(event: KeyboardEvent): boolean {
    const element: HTMLElement | undefined = this.occurrenceElementOf(event.target);
    const occurrence: CalendarOccurrence | undefined = this.occurrenceOf(element);
    if (element === undefined || occurrence === undefined) {
      return false;
    }
    switch (event.key) {
      case 'Delete':
      case 'Backspace':
        void this.deleteOccurrence(occurrence);
        return true;
      case 'ArrowLeft':
      case 'ArrowUp':
        this.focusNeighbour(element, -1);
        return true;
      case 'ArrowRight':
      case 'ArrowDown':
        this.focusNeighbour(element, 1);
        return true;
      default:
        return false;
    }
  }

  private occurrenceElementOf(target: EventTarget | null): HTMLElement | undefined {
    const element: Element | null = target instanceof Element ? target.closest('[data-occurrence]') : null;
    return element instanceof HTMLElement ? element : undefined;
  }

  private occurrenceOf(element: HTMLElement | undefined): CalendarOccurrence | undefined {
    const key: string | undefined = element?.dataset['occurrence'];
    return key === undefined
      ? undefined
      : this.occurrences().find((occurrence: CalendarOccurrence): boolean => occurrenceKey(occurrence) === key);
  }

  /** Moves the keyboard to the next (1) or previous (-1) event shown; the views list them in time order. */
  private focusNeighbour(element: HTMLElement, direction: number): void {
    const key: string | undefined = element.dataset['occurrence'];
    const all: ReadonlyArray<HTMLElement> = [
      ...this.document.querySelectorAll<HTMLElement>('.calendar__view [data-occurrence]'),
    ];
    let index: number = all.indexOf(element) + direction;
    // An event over several days is drawn once a day; step past its other pieces.
    while (all[index]?.dataset['occurrence'] === key) {
      index += direction;
    }
    all[index]?.focus();
  }

  /**
   * Deletes an event, asking first when it repeats; only the one occurrence goes. ⌘Z makes a single
   * event again, and puts back the date of a series Orbit keeps whole; Outlook and Google can't
   * bring back a deleted date, so the question says so.
   */
  private async deleteOccurrence(occurrence: CalendarOccurrence): Promise<void> {
    if (occurrence.isReadOnly || occurrence.isInvitation) {
      return;
    }
    let event: CalendarEvent;
    try {
      event = await this.store.getEvent(occurrence.eventId);
    } catch {
      return;
    }
    if (occurrence.isRecurring) {
      await this.deleteOneDate(occurrence, event);
      return;
    }
    const answer: NotifyAttendeesAnswer | undefined = await this.askToNotify(event, 'delete', 0);
    if (answer === undefined) {
      return;
    }
    if (
      await this.store.deleteEvent(
        { eventId: event.id, scope: EditScope.Series, notifyAttendees: answer === NotifyAttendeesAnswer.Send },
        isSingleEvent(event) ? draftOfEvent(event, event) : undefined,
        `Delete ${event.title}`,
      )
    ) {
      this.showUndoable(`Deleted ${event.title}`, Intent.Neutral);
    }
  }

  private async deleteOneDate(occurrence: CalendarOccurrence, event: CalendarEvent): Promise<void> {
    const canUndo: boolean = isKeptWhole(event);
    const confirmed: boolean = await this.confirm.ask({
      heading: `Delete “${occurrence.title}” on this day?`,
      message: canUndo
        ? 'It repeats: only this one is deleted. To delete them all, open it and choose All events.'
        : 'It repeats: only this one is deleted, and that can’t be undone. To delete them all, open it and choose All events.',
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!confirmed) {
      return;
    }
    const request: DeleteEventRequest = {
      eventId: occurrence.eventId,
      scope: EditScope.Occurrence,
      occurrenceStart: occurrence.occurrenceStart,
    };
    const label: string = `Delete ${occurrence.title}`;
    if (canUndo) {
      if (await this.store.deleteSeries(request, label)) {
        this.showUndoable(`Deleted ${occurrence.title}`, Intent.Neutral);
      }
      return;
    }
    if (await this.store.remove(request)) {
      this.store.refuseUndo(label, deleteUndoRefusal(EditScope.Occurrence, this.accountName(event)));
      this.toasts.show(`Deleted ${occurrence.title}`, Intent.Neutral);
    }
  }

  /**
   * A copy of the event at the same time, in the same calendar (or the usual one, for an event the
   * user can't change). Only this occurrence of a repeating event is copied, and nobody is invited,
   * so nothing is sent to anyone unasked.
   */
  private async duplicate(occurrence: CalendarOccurrence): Promise<void> {
    let event: CalendarEvent;
    try {
      event = await this.store.getEvent(occurrence.eventId);
    } catch {
      this.toasts.show('That event is no longer in your calendar.', Intent.Warning);
      return;
    }
    await this.copyTo(event, occurrence);
  }

  /** A one-off copy of an occurrence at other times (or the same), inviting nobody; ⌘Z removes it. */
  private async copyTo(event: CalendarEvent, times: EventTimes): Promise<void> {
    const isOwn: boolean =
      !event.isInvitation &&
      this.store.writableCalendars().some((calendar: CalendarSummary): boolean => calendar.id === event.calendarId);
    const calendarId: CalendarId | undefined = isOwn ? event.calendarId : this.defaultCalendarId();
    if (calendarId === undefined) {
      this.toasts.show('Add a calendar first.', Intent.Warning);
      return;
    }
    const saved: CalendarEvent | undefined = await this.store.createEvent(
      {
        scope: EditScope.Series,
        draft: { ...draftOfEvent(event, times), calendarId, recurrence: undefined, attendees: [] },
      },
      `Duplicate ${event.title}`,
    );
    if (saved !== undefined) {
      this.showUndoable(`Duplicated ${event.title}`, Intent.Success);
    }
  }

  private async copy(occurrence: CalendarOccurrence): Promise<void> {
    if (await this.store.copyText(describeOccurrence(occurrence, this.timeZone()))) {
      this.toasts.show('Copied', Intent.Neutral);
    }
  }

  private async moveToCalendar(occurrence: CalendarOccurrence, calendar: CalendarSummary): Promise<void> {
    if (calendar.id === occurrence.calendarId) {
      return;
    }
    let event: CalendarEvent;
    try {
      event = await this.store.getEvent(occurrence.eventId);
    } catch {
      return;
    }
    const request: SaveEventRequest = {
      eventId: event.id,
      scope: EditScope.Series,
      draft: { ...draftOfEvent(event, event), calendarId: calendar.id },
    };
    const label: string = `Move ${event.title} to ${calendar.name}`;
    // A series goes whole, made anew in the other calendar; ⌘Z puts the original back as it was.
    const saved: CalendarEvent | undefined = isKeptWhole(event)
      ? await this.store.changeSeries(request, label)
      : await this.store.changeEvent(request, draftOfEvent(event, event), label);
    if (saved !== undefined) {
      this.showUndoable(`Moved ${event.title} to ${calendar.name}`, Intent.Success);
    }
  }

  private defaultCalendarId(): CalendarId | undefined {
    return (
      this.settings().defaultCalendarId ??
      this.store
        .writableCalendars()
        .find((calendar: CalendarSummary): boolean => calendar.source === CalendarSourceKind.Local)?.id ??
      this.store.writableCalendars()[0]?.id
    );
  }

  /**
   * Asks, before a meeting the user organised is changed or deleted, whether to tell its people.
   * @returns Returns the answer (Send when there was nothing to ask), or `undefined` when cancelled.
   */
  private async askToNotify(
    event: CalendarEvent | undefined,
    change: NotifyChange,
    attendeeCount: number,
  ): Promise<NotifyAttendeesAnswer | undefined> {
    const source: CalendarSourceKind | undefined = this.calendars().find(
      (calendar: CalendarSummary): boolean => calendar.id === event?.calendarId,
    )?.source;
    const question: NotifyAttendeesData | undefined = notifyQuestionOf(event, source, change, attendeeCount);
    if (question === undefined) {
      return NotifyAttendeesAnswer.Send;
    }
    const ref: DialogRef<NotifyAttendeesAnswer, NotifyAttendeesDialog> = this.dialogs.open<
      NotifyAttendeesAnswer,
      NotifyAttendeesData,
      NotifyAttendeesDialog
    >(NotifyAttendeesDialog, { data: question, label: question.heading, width: '28rem' });
    return firstValueFrom(ref.closed);
  }

  private announceAnswer(result: RespondResult | undefined): void {
    if (result === undefined) {
      return;
    }
    // An invitation kept only in Orbit has nobody to tell the organiser; say so rather than imply it was sent.
    this.toasts.show(
      result.replyIcs === undefined || result.isReplySent === true
        ? 'Answer sent to the organiser'
        : 'Answer saved. Reply from Mail to tell the organiser.',
      Intent.Success,
    );
  }
}
