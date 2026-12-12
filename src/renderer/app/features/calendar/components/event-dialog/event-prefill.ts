import type { AttendeeDraft } from '@shared/calendar/models/attendee-draft';

/**
 * What a new event starts with when another part hands it over, such as an email the user made
 * an event from: its title, notes and people. The user changes any of it before saving.
 */
export interface EventPrefill {
  readonly title: string;
  readonly notes: string;
  readonly attendees: ReadonlyArray<AttendeeDraft>;
}
