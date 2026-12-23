import { computed, Injectable, signal, type Signal, type WritableSignal } from '@angular/core';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarSettings } from '@shared/calendar/models/calendar-settings';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import type { CalendarSyncStatus } from '@shared/calendar/models/calendar-sync-status';
import type { CalendarTodo } from '@shared/calendar/models/calendar-todo';
import type { CalendarTodoDue } from '@shared/calendar/models/calendar-todo-due';
import { CalendarViewKind } from '@shared/calendar/models/calendar-view-kind';
import type { CalendarId } from '@shared/calendar/models/calendar-id';
import type { CalendarColor } from '@shared/calendar/models/calendar-color';
import { defaultCalendarSettings } from '@shared/calendar/models/default-calendar-settings';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';
import type { ReminderItem } from '@shared/calendar/models/reminder-item';
import type { UnsentChange } from '@shared/calendar/models/unsent-change';
import type { DeleteEventRequest } from '@shared/calendar/requests/delete-event-request';
import type { ExportResult } from '@shared/calendar/requests/export-result';
import type { ImportResult } from '@shared/calendar/requests/import-result';
import type { ResolveUnsentRequest } from '@shared/calendar/requests/resolve-unsent-request';
import type { OccurrenceRangeRequest } from '@shared/calendar/requests/occurrence-range-request';
import type { PrintCalendarRequest } from '@shared/calendar/requests/print-calendar-request';
import type { RespondRequest } from '@shared/calendar/requests/respond-request';
import type { RespondResult } from '@shared/calendar/requests/respond-result';
import type { SaveEventRequest } from '@shared/calendar/requests/save-event-request';
import type { SubscribeRequest } from '@shared/calendar/requests/subscribe-request';
import type { WindowMenuRequest } from '@shared/popups/window-menu-request';
import { addDays } from '@shared/calendar/time/add-days';
import { addMonths } from '@shared/calendar/time/add-months';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { civilDateOf } from '@shared/calendar/time/civil-date-of';
import { formatCivilDate } from '@shared/calendar/time/format-civil-date';
import { startOfDay } from '@shared/calendar/time/start-of-day';
import { systemTimeZone } from '@shared/calendar/time/system-time-zone';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import { EditScope } from '@shared/calendar/models/edit-scope';
import type { EventDraft } from '@shared/calendar/models/event-draft';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';
import { CalendarHistory } from '../editing/calendar-history';
import type { CalendarHistoryEntry } from '../editing/calendar-history-entry';
import type { CalendarStep } from '../editing/calendar-step';
import { CalendarStepKind } from '../editing/calendar-step-kind';
import type { CalendarStepOutcome } from '../editing/calendar-step-outcome';
import { agendaLength, viewDays } from '../layout/view-days';
import { formatViewTitle } from '../layout/format-view-title';
import { printDocument } from '../layout/print-document';

/** The window kept on this computer around today (as the main process's sync keeps it). */
const keptBefore: number = 60 * 86_400_000;
const keptAfter: number = 365 * 86_400_000;

/**
 * The calendar screen's state: which calendars there are, the view and the date it shows, and the
 * occurrences in that range, kept in step with the main process. Every change goes through the
 * bridge; the main process owns the data.
 */
@Injectable()
export class CalendarViewStore {
  public readonly calendars: WritableSignal<ReadonlyArray<CalendarSummary>> = signal<ReadonlyArray<CalendarSummary>>(
    [],
  );
  public readonly settings: WritableSignal<CalendarSettings> = signal<CalendarSettings>(defaultCalendarSettings);
  public readonly status: WritableSignal<CalendarSyncStatus | undefined> = signal<CalendarSyncStatus | undefined>(
    undefined,
  );
  public readonly view: WritableSignal<CalendarViewKind> = signal<CalendarViewKind>(CalendarViewKind.Week);
  public readonly occurrences: WritableSignal<ReadonlyArray<CalendarOccurrence>> = signal<
    ReadonlyArray<CalendarOccurrence>
  >([]);
  public readonly invitations: WritableSignal<ReadonlyArray<CalendarOccurrence>> = signal<
    ReadonlyArray<CalendarOccurrence>
  >([]);
  public readonly error: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  /** Reminders that are due, snoozed or were missed. */
  public readonly reminders: WritableSignal<ReadonlyArray<ReminderItem>> = signal<ReadonlyArray<ReminderItem>>([]);
  /** True while a span beyond the usual window is being fetched from the accounts. */
  public readonly isLoadingRange: WritableSignal<boolean> = signal<boolean>(false);
  /** Changes that did not reach the user's accounts, waiting on the user. */
  public readonly unsent: WritableSignal<ReadonlyArray<UnsentChange>> = signal<ReadonlyArray<UnsentChange>>([]);
  public readonly isLoaded: WritableSignal<boolean> = signal<boolean>(false);
  /** The open to-dos due around the days shown, while the calendar shows to-dos. */
  public readonly todos: WritableSignal<ReadonlyArray<CalendarTodo>> = signal<ReadonlyArray<CalendarTodo>>([]);
  /** Now, moved on by the page every half minute so the "now" line and today follow the clock. */
  public readonly now: WritableSignal<number> = signal<number>(Date.now());

  public readonly showsTodos: Signal<boolean> = computed<boolean>((): boolean => this.settings().showTodos === true);
  public readonly timeZone: Signal<string> = computed<string>((): string =>
    this.settings().timeZone === '' ? systemTimeZone() : this.settings().timeZone,
  );
  public readonly today: Signal<CivilDate> = computed<CivilDate>((): CivilDate =>
    civilDateOf(this.now(), this.timeZone()),
  );
  public readonly focus: WritableSignal<CivilDate> = signal<CivilDate>(civilDateOf(Date.now(), systemTimeZone()));
  public readonly days: Signal<ReadonlyArray<CivilDate>> = computed<ReadonlyArray<CivilDate>>(
    (): ReadonlyArray<CivilDate> => viewDays(this.view(), this.focus(), this.settings()),
  );
  public readonly title: Signal<string> = computed<string>((): string =>
    formatViewTitle(this.view(), this.days(), this.focus()),
  );
  public readonly visibleOccurrences: Signal<ReadonlyArray<CalendarOccurrence>> = computed<
    ReadonlyArray<CalendarOccurrence>
  >((): ReadonlyArray<CalendarOccurrence> => {
    const hidden: ReadonlySet<CalendarId> = new Set<CalendarId>(
      this.calendars()
        .filter((calendar: CalendarSummary): boolean => !calendar.isVisible)
        .map((calendar: CalendarSummary): CalendarId => calendar.id),
    );
    return this.occurrences().filter((occurrence: CalendarOccurrence): boolean => !hidden.has(occurrence.calendarId));
  });
  public readonly writableCalendars: Signal<ReadonlyArray<CalendarSummary>> = computed<ReadonlyArray<CalendarSummary>>(
    (): ReadonlyArray<CalendarSummary> =>
      this.calendars().filter(
        (calendar: CalendarSummary): boolean =>
          !calendar.isReadOnly && calendar.source !== CalendarSourceKind.Subscribed,
      ),
  );

  /** The changes ⌘Z can take back and ⇧⌘Z do again. */
  public readonly history: CalendarHistory = new CalendarHistory();

  private isStarted: boolean = false;
  /** Whether the user has picked a view, so the default from settings no longer applies. */
  private isViewChosen: boolean = false;
  private request: number = 0;

  public constructor(private readonly bridge: OrbitBridge) {}

  public async start(): Promise<void> {
    if (this.isStarted) {
      return;
    }
    this.isStarted = true;
    this.bridge.calendar.onChanged((): void => {
      void this.refresh();
    });
    // The calendar shows before its settings arrive; a view or day the user picks in that moment
    // is theirs, and the defaults must not take it back.
    const focusBefore: CivilDate = this.focus();
    const settings: CalendarSettings = await this.bridge.calendar.getSettings();
    this.settings.set(settings);
    if (!this.isViewChosen) {
      this.view.set(settings.defaultView);
    }
    if (this.focus() === focusBefore) {
      this.focus.set(civilDateOf(Date.now(), this.timeZone()));
    }
    await this.refresh();
    this.isLoaded.set(true);
  }

  /** Fetches the calendars, settings and the shown range again. */
  public async refresh(): Promise<void> {
    const request: number = ++this.request;
    try {
      const [calendars, settings, status, invitations, unsent, reminders] = await Promise.all([
        this.bridge.calendar.listCalendars(),
        this.bridge.calendar.getSettings(),
        this.bridge.calendar.getSyncStatus(),
        this.bridge.calendar.listInvitations(),
        this.bridge.calendar.listUnsent(),
        this.bridge.calendar.listReminders(),
      ]);
      this.unsent.set(unsent);
      this.reminders.set(reminders);
      this.calendars.set(calendars);
      this.settings.set(settings);
      this.status.set(status);
      this.invitations.set(invitations);
      await this.loadRange(request);
    } catch {
      this.error.set('Orbit could not read your calendars.');
    }
  }

  public setView(view: CalendarViewKind): void {
    this.isViewChosen = true;
    this.view.set(view);
    void this.loadRange(++this.request);
  }

  public goToday(): void {
    this.goTo(this.today());
  }

  public goTo(date: CivilDate): void {
    this.focus.set(date);
    void this.loadRange(++this.request);
  }

  /** Moves a view's length forwards (1) or back (-1). */
  public step(direction: number): void {
    const focus: CivilDate = this.focus();
    switch (this.view()) {
      case CalendarViewKind.Day:
        this.goTo(addDays(focus, direction));
        return;
      case CalendarViewKind.Week:
      case CalendarViewKind.WorkWeek:
        this.goTo(addDays(focus, 7 * direction));
        return;
      case CalendarViewKind.Month:
        this.goTo(addMonths(focus, direction));
        return;
      case CalendarViewKind.Agenda:
        this.goTo(addDays(focus, agendaLength * direction));
        return;
      case CalendarViewKind.Year:
        this.goTo(addMonths(focus, 12 * direction));
        return;
    }
  }

  public tick(at: number = Date.now()): void {
    this.now.set(at);
  }

  public async getEvent(eventId: CalendarEventId): Promise<CalendarEvent> {
    return this.bridge.calendar.getEvent({ eventId });
  }

  /**
   * The kept copy of an event a search found on an account's server: its day is fetched from the
   * account, as going to any day beyond the kept window does, and the event found among that day's.
   * @param found The occurrence the search showed.
   * @param day Its day, in the calendar's zone.
   * @returns Returns the kept occurrence, or `undefined` when the account can't be reached or the
   * event is no longer there.
   */
  public async findKept(found: CalendarOccurrence, day: CivilDate): Promise<CalendarOccurrence | undefined> {
    const zone: string = this.timeZone();
    const range: OccurrenceRangeRequest = {
      start: new Date(startOfDay(day, zone)).toISOString(),
      end: new Date(startOfDay(addDays(day, 1), zone)).toISOString(),
    };
    try {
      await this.bridge.calendar.ensureRange(range);
      const kept: ReadonlyArray<CalendarOccurrence> = await this.bridge.calendar.listOccurrences(range);
      const inCalendar: ReadonlyArray<CalendarOccurrence> = kept.filter(
        (occurrence: CalendarOccurrence): boolean => occurrence.calendarId === found.calendarId,
      );
      // Outlook gives each occurrence of a series its own UID, so one found as its series is
      // known by its title and time instead.
      return (
        inCalendar.find((occurrence: CalendarOccurrence): boolean => occurrence.uid === found.uid) ??
        inCalendar.find(
          (occurrence: CalendarOccurrence): boolean =>
            occurrence.title === found.title && Date.parse(occurrence.start) === Date.parse(found.start),
        )
      );
    } catch {
      return undefined;
    }
  }

  /** The repeat of an Outlook or Google series; `undefined` when it can't be fetched (offline). */
  public async getSeriesRule(eventId: CalendarEventId): Promise<RecurrenceRule | undefined> {
    try {
      return (await this.bridge.calendar.getSeriesRule({ eventId })).rule;
    } catch {
      return undefined;
    }
  }

  public async save(request: SaveEventRequest): Promise<boolean> {
    return this.attempt('Orbit could not save the event.', async (): Promise<void> => {
      await this.bridge.calendar.saveEvent(request);
    });
  }

  /** Saves an event and answers with it as saved (a new one has its id), or `undefined` when it failed. */
  public async saveEvent(request: SaveEventRequest): Promise<CalendarEvent | undefined> {
    let saved: CalendarEvent | undefined;
    await this.attempt('Orbit could not save the event.', async (): Promise<void> => {
      saved = await this.bridge.calendar.saveEvent(request);
    });
    return saved;
  }

  /** Makes an event, remembering it so ⌘Z can take it away again. */
  public async createEvent(request: SaveEventRequest, label: string): Promise<CalendarEvent | undefined> {
    const saved: CalendarEvent | undefined = await this.saveEvent(request);
    if (saved !== undefined) {
      this.history.record({
        label,
        undo: { kind: CalendarStepKind.Delete, eventId: saved.id, scope: EditScope.Series },
        redo: { kind: CalendarStepKind.Create, scope: EditScope.Series, draft: request.draft },
      });
    }
    return saved;
  }

  /**
   * Changes an event. With what it was before, the change can be undone: the event (or the one
   * occurrence) is saved back as it was, and that is sent to the account like the change itself.
   */
  public async changeEvent(
    request: SaveEventRequest,
    before: EventDraft | undefined,
    label: string,
  ): Promise<CalendarEvent | undefined> {
    const saved: CalendarEvent | undefined = await this.saveEvent(request);
    if (saved !== undefined && before !== undefined) {
      // An account's own occurrence keeps naming itself by its date; a change to its whole series
      // is taken back as it was made, through the occurrence, and sends the repeat only as it did.
      const isWholeSeries: boolean = saved.isSeriesInstance && request.scope === EditScope.Series;
      const scope: EditScope = saved.isSeriesInstance && !isWholeSeries ? EditScope.Occurrence : EditScope.Series;
      const occurrenceStart: string | undefined =
        saved.isSeriesInstance && !isWholeSeries ? request.occurrenceStart : undefined;
      // One date of a series never carries the series' repeat.
      const isOneDate: boolean = request.scope === EditScope.Occurrence;
      this.history.record({
        label,
        undo: {
          kind: CalendarStepKind.Save,
          eventId: saved.id,
          scope,
          occurrenceStart,
          draft: isOneDate || isWholeSeries ? { ...before, recurrence: undefined } : before,
          repeatChanged: isWholeSeries ? false : undefined,
        },
        redo: {
          kind: CalendarStepKind.Save,
          eventId: saved.id,
          scope,
          occurrenceStart,
          draft: isOneDate ? { ...request.draft, recurrence: undefined } : request.draft,
          repeatChanged: isWholeSeries ? request.repeatChanged : undefined,
        },
      });
    }
    return saved;
  }

  /**
   * Changes a series Orbit keeps whole (on its own and CalDAV calendars): one date, this and the
   * dates after it, or all of them. The series is kept as it was first, so ⌘Z puts back exactly
   * that, its changed and deleted dates included, and sends it to the account like any change; a
   * series the change split off or moved elsewhere goes again.
   */
  public async changeSeries(request: SaveEventRequest, label: string): Promise<CalendarEvent | undefined> {
    const keptId: string | undefined =
      request.eventId === undefined ? undefined : await this.keepSeries(request.eventId);
    const saved: CalendarEvent | undefined = await this.saveEvent(request);
    if (saved === undefined) {
      return undefined;
    }
    if (keptId === undefined) {
      this.history.recordRefusal(label, 'Orbit couldn’t keep a copy of this series to put back.');
      return saved;
    }
    this.history.record({
      label,
      undo: { kind: CalendarStepKind.Restore, keptId, eventId: saved.id, scope: request.scope },
      redo: {
        kind: CalendarStepKind.Save,
        eventId: request.eventId,
        scope: request.scope,
        occurrenceStart: request.occurrenceStart,
        draft: request.draft,
        repeatChanged: request.repeatChanged,
      },
    });
    return saved;
  }

  /** Deletes one date, this and later dates, or all of a series Orbit keeps whole; as {@link changeSeries}. */
  public async deleteSeries(request: DeleteEventRequest, label: string): Promise<boolean> {
    const keptId: string | undefined = await this.keepSeries(request.eventId);
    const deleted: boolean = await this.remove(request);
    if (!deleted) {
      return false;
    }
    if (keptId === undefined) {
      this.history.recordRefusal(label, 'Orbit couldn’t keep a copy of this series to put back.');
      return true;
    }
    this.history.record({
      label,
      undo: { kind: CalendarStepKind.Restore, keptId, scope: request.scope },
      redo: {
        kind: CalendarStepKind.Delete,
        eventId: request.eventId,
        scope: request.scope,
        occurrenceStart: request.occurrenceStart,
      },
    });
    return true;
  }

  /** Deletes an event. With what it was, the deletion can be undone by making it again. */
  public async deleteEvent(
    request: DeleteEventRequest,
    before: EventDraft | undefined,
    label: string,
  ): Promise<boolean> {
    const deleted: boolean = await this.remove(request);
    if (deleted && before !== undefined) {
      this.history.record({
        label,
        undo: { kind: CalendarStepKind.Create, scope: EditScope.Series, draft: before },
        redo: { kind: CalendarStepKind.Delete, eventId: request.eventId, scope: EditScope.Series },
      });
    }
    return deleted;
  }

  /**
   * Takes back the last change; answers with it, or `undefined` when nothing was undone. A change
   * that can't be taken back is answered with too: its undo step says why.
   */
  public async undo(): Promise<CalendarHistoryEntry | undefined> {
    return this.history.undo(async (step: CalendarStep): Promise<CalendarStepOutcome> => this.runStep(step));
  }

  /** Makes the last change undone again; answers with it. */
  public async redo(): Promise<CalendarHistoryEntry | undefined> {
    return this.history.redo(async (step: CalendarStep): Promise<CalendarStepOutcome> => this.runStep(step));
  }

  /** Remembers a change made that ⌘Z can't take back, and why, so that ⌘Z says so. */
  public refuseUndo(label: string, reason: string): void {
    this.history.recordRefusal(label, reason);
  }

  public async remove(request: DeleteEventRequest): Promise<boolean> {
    return this.attempt('Orbit could not delete the event.', async (): Promise<void> => {
      await this.bridge.calendar.deleteEvent(request);
    });
  }

  public async respond(request: RespondRequest): Promise<RespondResult | undefined> {
    let result: RespondResult | undefined;
    await this.attempt('Orbit could not answer the invitation.', async (): Promise<void> => {
      result = await this.bridge.calendar.respond(request);
    });
    return result;
  }

  /** Opens a meeting's link in the system's browser (HTTPS only, checked again by the main process). */
  public async openLink(url: string): Promise<void> {
    await this.bridge.app.openExternal({ url });
  }

  /** Shows a menu over the window; answers with the chosen item's id. */
  public async showMenu(request: WindowMenuRequest): Promise<string | undefined> {
    return this.bridge.app.showMenu(request);
  }

  /** Puts text on the system clipboard; answers whether it did. */
  public async copyText(text: string): Promise<boolean> {
    try {
      return await this.bridge.app.copyText({ text });
    } catch {
      return false;
    }
  }

  public async snoozeReminder(reminder: ReminderItem, minutes: number): Promise<boolean> {
    return this.attempt('Orbit could not snooze the reminder.', async (): Promise<void> => {
      await this.bridge.calendar.snoozeReminder({ reminderKey: reminder.key, minutes });
    });
  }

  public async dismissReminder(reminder: ReminderItem): Promise<boolean> {
    return this.attempt('Orbit could not dismiss the reminder.', async (): Promise<void> => {
      await this.bridge.calendar.dismissReminder({ reminderKey: reminder.key });
    });
  }

  public async resolveUnsent(request: ResolveUnsentRequest): Promise<boolean> {
    return this.attempt('Orbit could not settle that change.', async (): Promise<void> => {
      await this.bridge.calendar.resolveUnsent(request);
    });
  }

  public async toggleCalendar(calendar: CalendarSummary): Promise<void> {
    // Shown or hidden at once; the main process remembers it.
    this.calendars.update((calendars: ReadonlyArray<CalendarSummary>): ReadonlyArray<CalendarSummary> =>
      calendars.map((item: CalendarSummary): CalendarSummary =>
        item.id === calendar.id ? { ...item, isVisible: !calendar.isVisible } : item,
      ),
    );
    await this.attempt('Orbit could not change the calendar.', async (): Promise<void> => {
      await this.bridge.calendar.updateCalendar({ calendarId: calendar.id, isVisible: !calendar.isVisible });
    });
  }

  /**
   * Fetches the to-dos for the days shown again: they change in To-dos, which doesn't tell the
   * calendar, so the calendar asks each time the user comes back to it.
   */
  public async refreshTodos(): Promise<void> {
    const days: ReadonlyArray<CivilDate> = this.days();
    const first: CivilDate | undefined = days[0];
    const last: CivilDate | undefined = days.at(-1);
    if (!this.isStarted || first === undefined || last === undefined) {
      return;
    }
    const request: number = this.request;
    const todos: ReadonlyArray<CalendarTodo> = await this.loadTodos(first, last);
    if (request === this.request) {
      this.todos.set(todos);
    }
  }

  /** Shows or hides the to-dos due on the days shown; the main process remembers it. */
  public async toggleTodos(): Promise<void> {
    const settings: CalendarSettings = { ...this.settings(), showTodos: !this.showsTodos() };
    this.settings.set(settings);
    await this.attempt('Orbit could not change the calendar.', async (): Promise<void> => {
      await this.bridge.calendar.updateSettings(settings);
    });
  }

  /** Completes a to-do ticked on the calendar, in To-dos; it leaves the calendar at once. */
  public async completeTodo(todo: CalendarTodo): Promise<boolean> {
    this.todos.update((todos: ReadonlyArray<CalendarTodo>): ReadonlyArray<CalendarTodo> =>
      todos.filter((item: CalendarTodo): boolean => item.id !== todo.id),
    );
    return this.attempt(`Orbit could not complete “${todo.title}”.`, async (): Promise<void> => {
      await this.bridge.calendar.completeTodo({ todoId: todo.id });
    });
  }

  /** Gives a to-do dragged on the calendar its new due day and time, in To-dos; it moves at once. */
  public async moveTodo(todo: CalendarTodo, due: CalendarTodoDue): Promise<boolean> {
    this.todos.update((todos: ReadonlyArray<CalendarTodo>): ReadonlyArray<CalendarTodo> =>
      todos.map((item: CalendarTodo): CalendarTodo => (item.id === todo.id ? { ...item, due } : item)),
    );
    return this.attempt(`Orbit could not move “${todo.title}”.`, async (): Promise<void> => {
      await this.bridge.calendar.moveTodo({ todoId: todo.id, due });
    });
  }

  public async recolor(calendar: CalendarSummary, color: CalendarColor): Promise<boolean> {
    return this.attempt('Orbit could not change the calendar.', async (): Promise<void> => {
      await this.bridge.calendar.updateCalendar({ calendarId: calendar.id, color });
    });
  }

  public async restyleCalendar(calendar: CalendarSummary, name: string, color: CalendarColor): Promise<boolean> {
    return this.attempt('Orbit could not change the calendar.', async (): Promise<void> => {
      await this.bridge.calendar.updateCalendar({ calendarId: calendar.id, name, color });
    });
  }

  public async createCalendar(name: string, color: CalendarColor): Promise<boolean> {
    return this.attempt('Orbit could not add the calendar.', async (): Promise<void> => {
      await this.bridge.calendar.createCalendar({ name, color });
    });
  }

  /**
   * Puts birthdays in Orbit's own calendar of that name, making it the first time; the same
   * person's birthday is updated, not added again.
   * @param name The calendar's name.
   * @param color Its colour, when it is new.
   * @param text The birthdays, as an .ics file.
   * @returns Returns how many birthdays there were, or `undefined` when they could not be added.
   */
  public async addBirthdays(name: string, color: CalendarColor, text: string): Promise<number | undefined> {
    let count: number | undefined;
    await this.attempt('Orbit could not add the birthdays.', async (): Promise<void> => {
      const existing: CalendarSummary | undefined = this.calendars().find(
        (calendar: CalendarSummary): boolean => calendar.source === CalendarSourceKind.Local && calendar.name === name,
      );
      const calendar: CalendarSummary = existing ?? (await this.bridge.calendar.createCalendar({ name, color }));
      const result: ImportResult = await this.bridge.calendar.importIcs({ calendarId: calendar.id, text });
      count = result.added + result.updated;
    });
    return count;
  }

  public async removeCalendar(calendar: CalendarSummary): Promise<boolean> {
    return this.attempt(`Orbit could not remove ${calendar.name}.`, async (): Promise<void> => {
      await this.bridge.calendar.deleteCalendar({ calendarId: calendar.id });
    });
  }

  public async subscribe(request: SubscribeRequest): Promise<boolean> {
    return this.attempt('Orbit could not read a calendar at that address.', async (): Promise<void> => {
      await this.bridge.calendar.subscribe(request);
    });
  }

  public async importIcs(calendarId: CalendarId, text: string): Promise<ImportResult | undefined> {
    let result: ImportResult | undefined;
    await this.attempt('Orbit could not read that calendar file.', async (): Promise<void> => {
      result = await this.bridge.calendar.importIcs({ calendarId, text });
    });
    return result;
  }

  public async exportIcs(calendarId: CalendarId): Promise<ExportResult | undefined> {
    let result: ExportResult | undefined;
    await this.attempt('Orbit could not export the calendar.', async (): Promise<void> => {
      result = await this.bridge.calendar.exportIcs({ calendarId });
    });
    return result;
  }

  public async updateSettings(settings: CalendarSettings): Promise<boolean> {
    return this.attempt('Orbit could not save the settings.', async (): Promise<void> => {
      this.settings.set(await this.bridge.calendar.updateSettings(settings));
    });
  }

  public async syncNow(): Promise<void> {
    await this.attempt('Orbit could not sync your calendars.', async (): Promise<void> => {
      this.status.set(await this.bridge.calendar.syncNow());
    });
  }

  /** Prints the view the user is on through the system's print dialog. */
  public async print(): Promise<boolean> {
    try {
      await this.bridge.calendar.print(this.printRequest());
      return true;
    } catch {
      this.error.set('Orbit could not print the calendar.');
      return false;
    }
  }

  /**
   * Keeps the view the user is on as a PDF where they choose.
   * @returns Returns the file's name, or `undefined` when the user cancelled or it failed.
   */
  public async savePdf(): Promise<string | undefined> {
    try {
      return (await this.bridge.calendar.savePdf(this.printRequest())).fileName;
    } catch {
      this.error.set('Orbit could not save the calendar as a PDF.');
      return undefined;
    }
  }

  public dismissError(): void {
    this.error.set(undefined);
  }

  private async loadRange(request: number): Promise<void> {
    const days: ReadonlyArray<CivilDate> = this.days();
    const first: CivilDate | undefined = days[0];
    const last: CivilDate | undefined = days.at(-1);
    if (first === undefined || last === undefined) {
      return;
    }
    const zone: string = this.timeZone();
    const range: OccurrenceRangeRequest = {
      start: new Date(startOfDay(first, zone)).toISOString(),
      end: new Date(startOfDay(addDays(last, 1), zone)).toISOString(),
    };
    await this.ensureRange(range, request);
    const [occurrences, todos] = await Promise.all([
      this.bridge.calendar.listOccurrences(range),
      this.loadTodos(first, last),
    ]);
    // A slower answer for a range the user has already left is dropped.
    if (request === this.request) {
      this.occurrences.set(occurrences);
      this.todos.set(todos);
    }
  }

  /**
   * The to-dos due a day either side of the days shown, as a to-do due at a time in another zone
   * may fall on a neighbouring day here. Without them (to-dos off, or not to be had) the view
   * still shows its events.
   */
  private async loadTodos(first: CivilDate, last: CivilDate): Promise<ReadonlyArray<CalendarTodo>> {
    if (!this.showsTodos()) {
      return [];
    }
    try {
      return await this.bridge.calendar.listDueTodos({
        from: formatCivilDate(addDays(first, -1)),
        to: formatCivilDate(addDays(last, 1)),
      });
    } catch {
      return [];
    }
  }

  /** Asks the accounts for a span beyond the window kept on this computer, showing Loading… meanwhile. */
  private async ensureRange(range: OccurrenceRangeRequest, request: number): Promise<void> {
    const now: number = this.now();
    if (Date.parse(range.start) >= now - keptBefore && Date.parse(range.end) <= now + keptAfter) {
      return;
    }
    this.isLoadingRange.set(true);
    try {
      await this.bridge.calendar.ensureRange(range);
    } catch {
      // Offline, say: what this computer has is shown.
    } finally {
      if (request === this.request) {
        this.isLoadingRange.set(false);
      }
    }
  }

  /** Keeps a series as it is before a change; `undefined` when it can't be put back whole. */
  private async keepSeries(eventId: CalendarEventId): Promise<string | undefined> {
    try {
      return (await this.bridge.calendar.keepSeries({ eventId })).keptId;
    } catch {
      return undefined;
    }
  }

  private async runStep(step: CalendarStep): Promise<CalendarStepOutcome> {
    if (step.kind === CalendarStepKind.Refuse) {
      return { isDone: false };
    }
    if (step.kind === CalendarStepKind.Restore) {
      const keptId: string | undefined = step.keptId;
      return {
        isDone:
          keptId !== undefined &&
          (await this.attempt('Orbit could not undo the change.', async (): Promise<void> => {
            await this.bridge.calendar.restoreSeries({ keptId, madeEventId: step.eventId });
          })),
      };
    }
    if (step.kind === CalendarStepKind.Delete) {
      return {
        isDone:
          step.eventId !== undefined &&
          (await this.remove({ eventId: step.eventId, scope: step.scope, occurrenceStart: step.occurrenceStart })),
      };
    }
    if (step.draft === undefined || (step.kind === CalendarStepKind.Save && step.eventId === undefined)) {
      return { isDone: false };
    }
    const saved: CalendarEvent | undefined = await this.saveEvent({
      eventId: step.kind === CalendarStepKind.Save ? step.eventId : undefined,
      scope: step.scope,
      occurrenceStart: step.occurrenceStart,
      draft: step.draft,
      repeatChanged: step.repeatChanged,
    });
    return { isDone: saved !== undefined, eventId: saved?.id };
  }

  private printRequest(): PrintCalendarRequest {
    const title: string = this.title();
    return {
      title,
      html: printDocument({
        view: this.view(),
        title,
        days: this.days(),
        focus: this.focus(),
        weekStart: this.settings().weekStart,
        occurrences: this.visibleOccurrences(),
        timeZone: this.timeZone(),
      }),
    };
  }

  private async attempt(message: string, work: () => Promise<void>): Promise<boolean> {
    try {
      await work();
      this.error.set(undefined);
      await this.refresh();
      return true;
    } catch {
      this.error.set(message);
      return false;
    }
  }
}
