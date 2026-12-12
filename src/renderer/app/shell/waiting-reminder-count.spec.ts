import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import { isCalendarEventId } from '@shared/calendar/models/is-calendar-event-id';
import type { ReminderItem } from '@shared/calendar/models/reminder-item';
import { ReminderState } from '@shared/calendar/models/reminder-state';
import { describe, expect, it } from 'vitest';

import { PreviewOrbitBridge } from '../core/platform/preview-orbit-bridge';
import { WaitingReminderCount } from './waiting-reminder-count';

const eventId: string = 'event-1';

function item(key: string, state: ReminderState): ReminderItem {
  if (!isCalendarEventId(eventId)) {
    throw new Error('Not an event id.');
  }
  const id: CalendarEventId = eventId;
  return {
    key,
    state,
    eventId: id,
    title: 'Call with Sam',
    start: '2026-11-20T10:00:00.000Z',
    onlineMeetingUrl: '',
  };
}

describe('WaitingReminderCount', (): void => {
  it('counts due and missed reminders, not snoozed ones, and follows dismissals', async (): Promise<void> => {
    const bridge: PreviewOrbitBridge = new PreviewOrbitBridge();
    bridge.calendar.reminders = [
      item('a', ReminderState.Due),
      item('b', ReminderState.Missed),
      item('c', ReminderState.Snoozed),
    ];
    const waiting: WaitingReminderCount = new WaitingReminderCount(bridge);
    await waiting.start();
    expect(waiting.count()).toBe(2);

    await bridge.calendar.dismissReminder({ reminderKey: 'a' });
    await waiting.refresh();
    expect(waiting.count()).toBe(1);
  });
});
