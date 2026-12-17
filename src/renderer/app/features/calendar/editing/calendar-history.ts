import { signal, type WritableSignal } from '@angular/core';
import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import { EditScope } from '@shared/calendar/models/edit-scope';

import type { CalendarHistoryEntry } from './calendar-history-entry';
import type { CalendarStep } from './calendar-step';
import { CalendarStepKind } from './calendar-step-kind';
import type { CalendarStepOutcome } from './calendar-step-outcome';
import type { CalendarStepRunner } from './calendar-step-runner';

/** How many changes can be taken back. */
const limit: number = 50;

/**
 * The changes made in the calendar that can be undone and redone (⌘Z, ⇧⌘Z). Undoing sends a save
 * or delete like any other, so it reaches the account just as the change did. An event made again
 * gets a new id, so the steps that name the old one are changed to name the new.
 */
export class CalendarHistory {
  private readonly undoable: WritableSignal<ReadonlyArray<CalendarHistoryEntry>> = signal<
    ReadonlyArray<CalendarHistoryEntry>
  >([]);
  private readonly redoable: WritableSignal<ReadonlyArray<CalendarHistoryEntry>> = signal<
    ReadonlyArray<CalendarHistoryEntry>
  >([]);
  private isBusy: boolean = false;

  /** What Undo would take back, such as "Move Lunch"; `undefined` when there is nothing. */
  public get undoLabel(): string | undefined {
    return this.undoable().at(-1)?.label;
  }

  public get redoLabel(): string | undefined {
    return this.redoable().at(-1)?.label;
  }

  /** Remembers a change just made; anything undone before it can no longer be redone. */
  public record(entry: CalendarHistoryEntry): void {
    this.undoable.set([...this.undoable().slice(-(limit - 1)), entry]);
    this.redoable.set([]);
  }

  /**
   * Remembers a change that can't be taken back, so that ⌘Z says why rather than quietly undoing
   * the change before it.
   */
  public recordRefusal(label: string, reason: string): void {
    const step: CalendarStep = { kind: CalendarStepKind.Refuse, scope: EditScope.Series, reason };
    this.record({ label, undo: step, redo: step });
  }

  /**
   * Takes back the last change.
   * @param run Carries out the step.
   * @returns Returns the change taken back, or `undefined` when there was none or it failed (it is
   * then forgotten: the event has probably changed or gone since). A change that can't be taken
   * back is answered with, and forgotten, without anything being run: its undo step says why.
   */
  public async undo(run: CalendarStepRunner): Promise<CalendarHistoryEntry | undefined> {
    return this.step(true, run);
  }

  /** Makes the last change undone again; as {@link undo}. */
  public async redo(run: CalendarStepRunner): Promise<CalendarHistoryEntry | undefined> {
    return this.step(false, run);
  }

  private async step(isUndo: boolean, run: CalendarStepRunner): Promise<CalendarHistoryEntry | undefined> {
    const from: WritableSignal<ReadonlyArray<CalendarHistoryEntry>> = isUndo ? this.undoable : this.redoable;
    const to: WritableSignal<ReadonlyArray<CalendarHistoryEntry>> = isUndo ? this.redoable : this.undoable;
    const entry: CalendarHistoryEntry | undefined = from().at(-1);
    // One at a time: a second ⌘Z while the first is on its way would race it.
    if (entry === undefined || this.isBusy) {
      return undefined;
    }
    from.set(from().slice(0, -1));
    const step: CalendarStep = isUndo ? entry.undo : entry.redo;
    if (step.kind === CalendarStepKind.Refuse) {
      return entry;
    }
    this.isBusy = true;
    try {
      const outcome: CalendarStepOutcome = await run(step);
      if (!outcome.isDone) {
        return undefined;
      }
      to.set([...to(), entry]);
      // Both steps name the same event, except that making one names none.
      const previous: CalendarEventId | undefined = entry.undo.eventId ?? entry.redo.eventId;
      if (previous !== undefined && outcome.eventId !== undefined && outcome.eventId !== previous) {
        this.replaceEventId(previous, outcome.eventId);
      }
      return entry;
    } finally {
      this.isBusy = false;
    }
  }

  private replaceEventId(previous: CalendarEventId, next: CalendarEventId): void {
    this.undoable.set(this.withEventId(this.undoable(), previous, next));
    this.redoable.set(this.withEventId(this.redoable(), previous, next));
  }

  private withEventId(
    entries: ReadonlyArray<CalendarHistoryEntry>,
    previous: CalendarEventId,
    next: CalendarEventId,
  ): ReadonlyArray<CalendarHistoryEntry> {
    return entries.map((entry: CalendarHistoryEntry): CalendarHistoryEntry => ({
      ...entry,
      undo: entry.undo.eventId === previous ? { ...entry.undo, eventId: next } : entry.undo,
      redo: entry.redo.eventId === previous ? { ...entry.redo, eventId: next } : entry.redo,
    }));
  }
}
