import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';

import type { NotifyAttendeesData } from './notify-attendees-data';
import type { NotifyChange } from './notify-change';

const serviceNames: ReadonlyMap<CalendarSourceKind, string> = new Map<CalendarSourceKind, string>([
  [CalendarSourceKind.Microsoft, 'Outlook'],
  [CalendarSourceKind.ICloud, 'iCloud'],
  [CalendarSourceKind.CalDav, 'Your calendar server'],
]);

function people(count: number): string {
  return count === 1 ? '1 person' : `${String(count)} people`;
}

/**
 * What to ask before a meeting the user organised is changed or deleted, or `undefined` when there
 * is nobody to tell or nothing to choose. Google and Orbit's own calendars can change a meeting
 * without telling anyone, so they offer Don't Send; Outlook and CalDAV servers always tell the
 * attendees, so only a delete is asked about, to be sure.
 * @param event The meeting as it was.
 * @param source The service of its calendar.
 * @param change Whether it is being changed or deleted.
 * @param attendeeCount How many people it has after the change (before it, for a delete).
 * @returns Returns the question.
 */
export function notifyQuestionOf(
  event: CalendarEvent | undefined,
  source: CalendarSourceKind | undefined,
  change: NotifyChange,
  attendeeCount: number,
): NotifyAttendeesData | undefined {
  if (event === undefined || event.isInvitation || event.isReadOnly) {
    return undefined;
  }
  const count: number = Math.max(attendeeCount, event.attendees.length);
  if (count === 0) {
    return undefined;
  }
  const canSkip: boolean =
    source === CalendarSourceKind.Google || (source === CalendarSourceKind.Local && event.organizer !== undefined);
  if (change === 'save') {
    return canSkip
      ? {
          heading: 'Send an update to attendees?',
          message: `${people(count)} will get the meeting as it now is.`,
          sendLabel: 'Send',
          canSkip: true,
          isDestructive: false,
        }
      : undefined;
  }
  if (canSkip) {
    return {
      heading: 'Send a cancellation to attendees?',
      message: `${people(count)} will be told “${event.title}” is cancelled.`,
      sendLabel: 'Delete and Send',
      canSkip: true,
      isDestructive: true,
    };
  }
  const service: string | undefined = source === undefined ? undefined : serviceNames.get(source);
  if (service === undefined) {
    return undefined;
  }
  return {
    heading: `Cancel “${event.title}” for everyone?`,
    message: `${service} tells the ${people(count)} on this meeting that it is cancelled.`,
    sendLabel: 'Delete and Tell Them',
    canSkip: false,
    isDestructive: true,
  };
}
