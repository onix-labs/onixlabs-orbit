import { signal, type WritableSignal } from '@angular/core';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';

import type { DayDragKind } from './day-drag-kind';
import type { DayDragState } from './day-drag-state';

/**
 * Follows a drag by whole days, for the month view and the week's all-day row: the press on an
 * event, the day under the pointer as it moves, and the letting go. The element pressed in keeps
 * the pointer until then, so the drag goes on over other days' events.
 */
export class DayDragTracker {
  public readonly drag: WritableSignal<DayDragState | undefined> = signal<DayDragState | undefined>(undefined);

  public begin(
    event: PointerEvent,
    occurrence: CalendarOccurrence,
    kind: DayDragKind,
    index: number,
    holder: HTMLElement,
  ): void {
    this.drag.set({
      kind,
      pointerId: event.pointerId,
      occurrence,
      originIndex: index,
      index,
      hasMoved: false,
      isCopy: event.altKey,
    });
    try {
      holder.setPointerCapture(event.pointerId);
    } catch {
      // Not every environment lets a page capture the pointer; the drag still works inside the view.
    }
  }

  public update(event: PointerEvent, index: number | undefined): void {
    const drag: DayDragState | undefined = this.drag();
    if (drag?.pointerId !== event.pointerId || index === undefined) {
      return;
    }
    this.drag.set({ ...drag, index, hasMoved: drag.hasMoved || index !== drag.originIndex, isCopy: event.altKey });
  }

  /** Ends the drag; answers with it, or `undefined` when this pointer wasn't dragging. */
  public end(event: PointerEvent): DayDragState | undefined {
    const drag: DayDragState | undefined = this.drag();
    if (drag?.pointerId !== event.pointerId) {
      return undefined;
    }
    this.drag.set(undefined);
    return { ...drag, isCopy: event.altKey };
  }

  public cancel(): void {
    this.drag.set(undefined);
  }
}
