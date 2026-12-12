/** 1 January 2024, from which Orbit counts the versions of the meetings it sends. */
const sequenceEpoch: number = Date.UTC(2024, 0, 1);

/**
 * The SEQUENCE of a meeting Orbit sends from one of its own calendars. Every invitation, update and
 * cancellation must carry a larger one than the last, or the attendees' calendars ignore it; Orbit
 * keeps no counter for its own events, so it counts the seconds since 2024, which only grow.
 * @param now Now.
 * @returns Returns the sequence.
 */
export function meetingSequence(now: number): number {
  return Math.max(0, Math.floor((now - sequenceEpoch) / 1000));
}
