import { describe, expect, it } from 'vitest';

import { ExternalUrlPolicy } from '../../security/external-url-policy';
import { ReminderAction } from './reminder-action';
import { reminderActionsFor } from './reminder-actions-for';
import type { ReminderNotice } from './reminder-notice';

function notice(onlineMeetingUrl: string): ReminderNotice {
  return {
    key: 'k',
    title: 'Stand-up',
    start: '2026-11-24T10:00:00.000Z',
    isAllDay: false,
    location: '',
    onlineMeetingUrl,
    minutesUntil: 5,
  };
}

describe('reminderActionsFor', (): void => {
  const policy: ExternalUrlPolicy = new ExternalUrlPolicy();

  it('offers Join first for a meeting with a link', (): void => {
    expect(reminderActionsFor(notice('https://teams.microsoft.com/l/meetup-join/abc'), policy)).toEqual([
      ReminderAction.Join,
      ReminderAction.SnoozeFive,
      ReminderAction.SnoozeFifteen,
      ReminderAction.SnoozeHour,
      ReminderAction.SnoozeUntilStart,
    ]);
  });

  it('offers only the snoozes without a link', (): void => {
    expect(reminderActionsFor({ ...notice(''), minutesUntil: 0 }, policy)).toEqual([
      ReminderAction.SnoozeFive,
      ReminderAction.SnoozeFifteen,
      ReminderAction.SnoozeHour,
    ]);
  });

  it('never offers to open a link that is not plain HTTPS', (): void => {
    for (const url of [
      'http://zoom.example/j/1',
      'javascript:alert(1)',
      'file:///etc/passwd',
      'zoommtg://zoom.us/join?confno=1',
      'https://user:secret@meet.example/abc',
      'not a link',
    ]) {
      expect(reminderActionsFor(notice(url), policy)).not.toContain(ReminderAction.Join);
    }
  });
});
