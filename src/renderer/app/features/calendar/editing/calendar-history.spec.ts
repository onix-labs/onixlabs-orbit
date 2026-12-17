import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import { EditScope } from '@shared/calendar/models/edit-scope';
import type { EventDraft } from '@shared/calendar/models/event-draft';
import { isCalendarEventId } from '@shared/calendar/models/is-calendar-event-id';
import { isCalendarId } from '@shared/calendar/models/is-calendar-id';
import { describe, expect, it } from 'vitest';

import { CalendarHistory } from './calendar-history';
import type { CalendarHistoryEntry } from './calendar-history-entry';
import type { CalendarStep } from './calendar-step';
import { CalendarStepKind } from './calendar-step-kind';
import type { CalendarStepOutcome } from './calendar-step-outcome';

function eventId(value: string): CalendarEventId {
  if (!isCalendarEventId(value)) {
    throw new Error('Bad id.');
  }
  return value;
}

function draft(start: string): EventDraft {
  const calendarId: string = 'calendar-home';
  if (!isCalendarId(calendarId)) {
    throw new Error('Bad id.');
  }
  return {
    calendarId,
    title: 'Lunch',
    location: '',
    notes: '',
    onlineMeetingUrl: '',
    isAllDay: false,
    start,
    end: start,
    timeZone: 'UTC',
    attendees: [],
  };
}

/** Records the steps it is given, and makes each new event with the next id. */
class FakeCalendar {
  public readonly steps: Array<CalendarStep> = [];
  public isFailing: boolean = false;
  private next: number = 10;

  public async run(step: CalendarStep): Promise<CalendarStepOutcome> {
    this.steps.push(step);
    if (this.isFailing) {
      return Promise.resolve({ isDone: false });
    }
    if (step.kind === CalendarStepKind.Restore) {
      return Promise.resolve({ isDone: true });
    }
    // "This and following" splits off a new series, with an id of its own.
    if (step.kind === CalendarStepKind.Create || step.scope === EditScope.Following) {
      this.next += 1;
      return Promise.resolve({ isDone: true, eventId: eventId(`event-${String(this.next)}`) });
    }
    return Promise.resolve({ isDone: true, eventId: step.eventId });
  }
}

function move(id: CalendarEventId): CalendarHistoryEntry {
  return {
    label: 'Move Lunch',
    undo: { kind: CalendarStepKind.Save, eventId: id, scope: EditScope.Series, draft: draft('09:00') },
    redo: { kind: CalendarStepKind.Save, eventId: id, scope: EditScope.Series, draft: draft('10:00') },
  };
}

function removal(id: CalendarEventId): CalendarHistoryEntry {
  return {
    label: 'Delete Lunch',
    undo: { kind: CalendarStepKind.Create, scope: EditScope.Series, draft: draft('09:00') },
    redo: { kind: CalendarStepKind.Delete, eventId: id, scope: EditScope.Series },
  };
}

describe('CalendarHistory', (): void => {
  it('undoes the last change, then redoes it', async (): Promise<void> => {
    const history: CalendarHistory = new CalendarHistory();
    const calendar: FakeCalendar = new FakeCalendar();
    history.record(move(eventId('event-1')));

    expect(history.undoLabel).toBe('Move Lunch');
    await history.undo(async (step: CalendarStep): Promise<CalendarStepOutcome> => calendar.run(step));
    expect(calendar.steps.at(-1)?.draft?.start).toBe('09:00');
    expect(history.undoLabel).toBeUndefined();
    expect(history.redoLabel).toBe('Move Lunch');

    await history.redo(async (step: CalendarStep): Promise<CalendarStepOutcome> => calendar.run(step));
    expect(calendar.steps.at(-1)?.draft?.start).toBe('10:00');
    expect(history.undoLabel).toBe('Move Lunch');
  });

  it('forgets what was undone once something new is done', async (): Promise<void> => {
    const history: CalendarHistory = new CalendarHistory();
    const calendar: FakeCalendar = new FakeCalendar();
    history.record(move(eventId('event-1')));
    await history.undo(async (step: CalendarStep): Promise<CalendarStepOutcome> => calendar.run(step));

    history.record(move(eventId('event-2')));

    expect(history.redoLabel).toBeUndefined();
  });

  it('follows an event made again under a new id, in every change that names it', async (): Promise<void> => {
    const history: CalendarHistory = new CalendarHistory();
    const calendar: FakeCalendar = new FakeCalendar();
    history.record(move(eventId('event-1')));
    history.record(removal(eventId('event-1')));

    await history.undo(async (step: CalendarStep): Promise<CalendarStepOutcome> => calendar.run(step));
    await history.undo(async (step: CalendarStep): Promise<CalendarStepOutcome> => calendar.run(step));
    await history.redo(async (step: CalendarStep): Promise<CalendarStepOutcome> => calendar.run(step));
    await history.redo(async (step: CalendarStep): Promise<CalendarStepOutcome> => calendar.run(step));

    expect(calendar.steps.map((step: CalendarStep): string => `${step.kind} ${step.eventId ?? ''}`)).toEqual([
      'create ',
      'save event-11',
      'save event-11',
      'delete event-11',
    ]);
  });

  it('says a change can’t be undone without running anything, then undoes the one before', async (): Promise<void> => {
    const history: CalendarHistory = new CalendarHistory();
    const calendar: FakeCalendar = new FakeCalendar();
    history.record(move(eventId('event-1')));
    history.recordRefusal('Delete Standup', 'Outlook can’t bring it back.');

    const refused: CalendarHistoryEntry | undefined = await history.undo(
      async (step: CalendarStep): Promise<CalendarStepOutcome> => calendar.run(step),
    );

    expect(refused?.undo.kind).toBe(CalendarStepKind.Refuse);
    expect(refused?.undo.reason).toBe('Outlook can’t bring it back.');
    expect(calendar.steps).toEqual([]);
    expect(history.redoLabel).toBeUndefined();
    expect(history.undoLabel).toBe('Move Lunch');
  });

  it('puts a split series back, and follows the series split off anew when redone', async (): Promise<void> => {
    const history: CalendarHistory = new CalendarHistory();
    const calendar: FakeCalendar = new FakeCalendar();
    history.record({
      label: 'Change Lunch',
      undo: {
        kind: CalendarStepKind.Restore,
        keptId: 'kept-1',
        eventId: eventId('event-5'),
        scope: EditScope.Following,
      },
      redo: {
        kind: CalendarStepKind.Save,
        eventId: eventId('event-1'),
        scope: EditScope.Following,
        occurrenceStart: '09:00',
        draft: draft('09:00'),
      },
    });
    history.record(move(eventId('event-5')));

    await history.undo(async (step: CalendarStep): Promise<CalendarStepOutcome> => calendar.run(step));
    await history.undo(async (step: CalendarStep): Promise<CalendarStepOutcome> => calendar.run(step));
    await history.redo(async (step: CalendarStep): Promise<CalendarStepOutcome> => calendar.run(step));
    await history.redo(async (step: CalendarStep): Promise<CalendarStepOutcome> => calendar.run(step));
    await history.undo(async (step: CalendarStep): Promise<CalendarStepOutcome> => calendar.run(step));
    await history.undo(async (step: CalendarStep): Promise<CalendarStepOutcome> => calendar.run(step));

    expect(calendar.steps.map((step: CalendarStep): string => `${step.kind} ${step.eventId ?? ''}`)).toEqual([
      'save event-5',
      'restore event-5',
      'save event-1',
      'save event-11',
      'save event-11',
      'restore event-11',
    ]);
    expect(calendar.steps[1]?.keptId).toBe('kept-1');
  });

  it('drops a change that could not be undone', async (): Promise<void> => {
    const history: CalendarHistory = new CalendarHistory();
    const calendar: FakeCalendar = new FakeCalendar();
    history.record(move(eventId('event-1')));
    calendar.isFailing = true;

    const undone: CalendarHistoryEntry | undefined = await history.undo(
      async (step: CalendarStep): Promise<CalendarStepOutcome> => calendar.run(step),
    );

    expect(undone).toBeUndefined();
    expect(history.undoLabel).toBeUndefined();
    expect(history.redoLabel).toBeUndefined();
  });
});
