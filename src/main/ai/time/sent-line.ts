import { describeMoment } from './describe-moment';

/**
 * The line that starts each of the user's messages as the model reads it, saying when it was sent.
 * It is written from the message's own time, so earlier messages read the same on every call and
 * the provider's cache still holds; the newest one tells the model today's date.
 * @param at When the message was sent, as an ISO string.
 * @param timeZone The user's time zone.
 * @returns Returns the line, or an empty string when the time cannot be read.
 */
export function sentLine(at: string, timeZone: string): string {
  const moment: Date = new Date(at);
  return Number.isNaN(moment.getTime()) ? '' : `[Sent ${describeMoment(moment, timeZone)}]`;
}
