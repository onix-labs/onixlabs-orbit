import type { CalendarId } from '@shared/calendar/models/calendar-id';
import { EditScope } from '@shared/calendar/models/edit-scope';
import type { SaveEventRequest } from '@shared/calendar/requests/save-event-request';

import type { EventTimes } from './event-times';

function sameInstant(left: string, right: string): boolean {
  return Date.parse(left) === Date.parse(right);
}

/**
 * Why a change to an occurrence of an Outlook or Google series can't be undone, if it can't. One
 * occurrence is saved back as it was, and so is the whole series when only its details changed.
 * But a series cut short ("this and following") or given new times or a new repeat loses its
 * changed and deleted dates in the account, which Orbit can't put back.
 * Moving one occurrence to another calendar deletes it from the series, which can't come back either.
 * @param request The change.
 * @param before The occurrence's times before it.
 * @param calendarId The occurrence's calendar.
 * @param account What the user calls the account: "Outlook", "Google Calendar".
 * @returns Returns the reason, or `undefined` when the change can be undone.
 */
export function saveUndoRefusal(
  request: SaveEventRequest,
  before: EventTimes,
  calendarId: CalendarId,
  account: string,
): string | undefined {
  switch (request.scope) {
    case EditScope.Occurrence:
      return request.draft.calendarId === calendarId
        ? undefined
        : `${account} can’t bring back a date moved out of a series, so this can’t be undone.`;
    case EditScope.Following:
      return `${account} can’t put back a series once it is cut short, so changing this and following events can’t be undone.`;
    case EditScope.Series: {
      const sameTimes: boolean =
        request.draft.isAllDay === before.isAllDay &&
        sameInstant(request.draft.start, before.start) &&
        sameInstant(request.draft.end, before.end);
      const sameRepeat: boolean = request.repeatChanged !== true && request.draft.recurrence === undefined;
      return sameTimes && sameRepeat
        ? undefined
        : `${account} drops a series’ changed and deleted dates when its times or repeat change, so this can’t be undone.`;
    }
  }
}
