import type { ParamMap } from '@angular/router';
import type { AttendeeDraft } from '@shared/calendar/models/attendee-draft';

import type { EventPrefill } from '../../components/event-dialog/event-prefill';

const emailPattern: RegExp = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Reads the new event another part handed over in the calendar's address: `newEvent=1` with its
 * `title`, `notes` and one person (`attendee`, `attendeeName`), as Mail's "New event from this
 * message" sends. Everything is cut to the lengths the event window takes, and a person whose
 * address isn't an email address is left out.
 * @param params The query.
 * @returns Returns what the new event starts with, or `undefined` when none was handed over.
 */
export function eventPrefillOf(params: ParamMap): EventPrefill | undefined {
  if (params.get('newEvent') !== '1') {
    return undefined;
  }
  const email: string = (params.get('attendee') ?? '').trim().toLowerCase();
  const name: string = (params.get('attendeeName') ?? '').replace(/\s+/g, ' ').trim().slice(0, 200);
  const attendees: ReadonlyArray<AttendeeDraft> =
    email.length <= 320 && emailPattern.test(email) ? [{ email, name, isOptional: false }] : [];
  return {
    title: (params.get('title') ?? '').replace(/\s+/g, ' ').trim().slice(0, 500),
    notes: (params.get('notes') ?? '').slice(0, 20_000),
    attendees,
  };
}
