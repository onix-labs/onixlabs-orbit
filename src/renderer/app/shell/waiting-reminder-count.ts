import { Injectable, signal, type Signal, type WritableSignal } from '@angular/core';
import type { ReminderItem } from '@shared/calendar/models/reminder-item';
import { ReminderState } from '@shared/calendar/models/reminder-state';

import { OrbitBridge } from '../core/platform/orbit-bridge';

/** A due reminder leaves the list when its event ends, with no change to hear of, so look again. */
const lookAgainEvery: number = 60_000;

/**
 * Reminders waiting for the user (shown or missed, not dismissed or snoozed), for the badge on
 * Calendar in the side strip, so a dismissed or missed notification still leaves a mark. Follows
 * the calendar's change events, which reminders firing, snoozes and dismissals send.
 */
@Injectable({ providedIn: 'root' })
export class WaitingReminderCount {
  public readonly count: Signal<number>;
  private readonly current: WritableSignal<number> = signal<number>(0);
  private isStarted: boolean = false;
  /** Bumped by each look, so a slow answer never replaces a newer one. */
  private generation: number = 0;

  public constructor(private readonly bridge: OrbitBridge) {
    this.count = this.current.asReadonly();
  }

  public async start(): Promise<void> {
    if (this.isStarted) {
      return;
    }
    this.isStarted = true;
    this.bridge.calendar.onChanged((): void => {
      void this.refresh();
    });
    setInterval((): void => {
      void this.refresh();
    }, lookAgainEvery);
    await this.refresh();
  }

  /** Counts the waiting reminders again. */
  public async refresh(): Promise<void> {
    const generation: number = ++this.generation;
    try {
      const items: ReadonlyArray<ReminderItem> = await this.bridge.calendar.listReminders();
      if (generation === this.generation) {
        this.current.set(items.filter((item: ReminderItem): boolean => item.state !== ReminderState.Snoozed).length);
      }
    } catch {
      // The badge is a nicety: if the reminders cannot be read now, the next change counts them.
    }
  }
}
