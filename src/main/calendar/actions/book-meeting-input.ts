import type { AttendeeDraft } from '@shared/calendar/models/attendee-draft';

import type { AddEventInput } from './add-event-input';

/**
 * The input of `calendar.book-meeting`: an event that invites other people.
 */
export interface BookMeetingInput extends AddEventInput {
  readonly attendees: ReadonlyArray<AttendeeDraft>;
}
