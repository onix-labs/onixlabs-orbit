import type { ExternalUrlPolicy } from '../../security/external-url-policy';
import { ReminderAction } from './reminder-action';
import type { ReminderNotice } from './reminder-notice';

/**
 * The buttons a reminder offers: Join first when the meeting has a link Orbit may open (HTTPS, no
 * user name or password in it, as for every link Orbit hands to the system), then the snoozes (5
 * and 15 minutes, an hour, and until it starts while it hasn't).
 * @param notice The reminder.
 * @param policy Which links may be opened.
 * @returns Returns the buttons, in order.
 */
export function reminderActionsFor(notice: ReminderNotice, policy: ExternalUrlPolicy): ReadonlyArray<ReminderAction> {
  const snoozes: ReadonlyArray<ReminderAction> = [
    ReminderAction.SnoozeFive,
    ReminderAction.SnoozeFifteen,
    ReminderAction.SnoozeHour,
    ...(notice.minutesUntil > 1 && !notice.isAllDay ? [ReminderAction.SnoozeUntilStart] : []),
  ];
  return notice.onlineMeetingUrl !== '' && policy.isAllowed(notice.onlineMeetingUrl)
    ? [ReminderAction.Join, ...snoozes]
    : snoozes;
}
