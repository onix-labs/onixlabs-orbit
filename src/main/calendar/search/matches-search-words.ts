import type { CalendarAttendee } from '@shared/calendar/models/calendar-attendee';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';

function folded(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/**
 * Whether an event has every word typed at the start of a word in its title, place, notes or
 * people, as the search of the events kept on this computer matches them. Servers each match in
 * their own way (Outlook and CalDAV by title alone, Google by whole words), so what they send is
 * held to the same rule before it shows.
 * @param event The event.
 * @param words The words typed (from `searchWordsOf`).
 * @returns Returns true when every word is found.
 */
export function matchesSearchWords(event: CalendarEvent, words: ReadonlyArray<string>): boolean {
  const people: ReadonlyArray<string> = event.attendees.flatMap((attendee: CalendarAttendee): ReadonlyArray<string> => [
    attendee.name,
    attendee.email,
  ]);
  const text: string = [event.title, event.location, event.notes, ...people].join(' ');
  const found: ReadonlyArray<string> = folded(text).match(/[\p{L}\p{N}_]+/gu) ?? [];
  return words.every((word: string): boolean => {
    const wanted: string = folded(word);
    return found.some((candidate: string): boolean => candidate.startsWith(wanted));
  });
}
