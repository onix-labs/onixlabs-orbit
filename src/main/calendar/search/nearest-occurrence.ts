import { eventTimeRange } from '@shared/calendar/recurrence/event-time-range';
import { expandEvents } from '@shared/calendar/recurrence/expand-events';
import type { ExpandedOccurrence } from '@shared/calendar/recurrence/expanded-occurrence';

import type { EventSearchMatch } from '../storage/event-search-match';

const day: number = 86_400_000;
/**
 * The spans looked through in turn, from the moment outwards: most series have an occurrence in
 * the first week or month, nearly all in the first year, and only a sparse or long-finished one
 * needs more. Ten years is as far as a search looks.
 */
const reaches: ReadonlyArray<number> = [8 * day, 31 * day, 400 * day, 3653 * day];

function endOf(occurrence: ExpandedOccurrence, zone: string): number {
  return eventTimeRange(occurrence.end, zone);
}

function startOf(occurrence: ExpandedOccurrence, zone: string): number {
  return eventTimeRange(occurrence.start, zone);
}

function next(match: EventSearchMatch, now: number, zone: string): ExpandedOccurrence | undefined {
  const from: number = Math.max(now, match.earliest - day);
  const limit: number = Math.min(match.latest ?? Number.POSITIVE_INFINITY, from + (reaches.at(-1) ?? 0));
  let windowStart: number = from;
  for (const reach of reaches) {
    const windowEnd: number = Math.min(from + reach, limit);
    if (windowEnd <= windowStart) {
      break;
    }
    const found: ReadonlyArray<ExpandedOccurrence> = expandEvents(match.events, windowStart, windowEnd, zone).filter(
      (occurrence: ExpandedOccurrence): boolean => endOf(occurrence, zone) > now,
    );
    if (found.length > 0) {
      return found.reduce((best: ExpandedOccurrence, occurrence: ExpandedOccurrence): ExpandedOccurrence =>
        startOf(occurrence, zone) < startOf(best, zone) ? occurrence : best,
      );
    }
    windowStart = windowEnd;
  }
  return undefined;
}

function previous(match: EventSearchMatch, now: number, zone: string): ExpandedOccurrence | undefined {
  const to: number = Math.min(now, match.latest ?? now);
  const limit: number = Math.max(match.earliest - day, to - (reaches.at(-1) ?? 0));
  let windowEnd: number = to;
  for (const reach of reaches) {
    const windowStart: number = Math.max(to - reach, limit);
    if (windowEnd <= windowStart) {
      break;
    }
    const found: ReadonlyArray<ExpandedOccurrence> = expandEvents(match.events, windowStart, windowEnd, zone).filter(
      (occurrence: ExpandedOccurrence): boolean => endOf(occurrence, zone) <= now,
    );
    if (found.length > 0) {
      return found.reduce((best: ExpandedOccurrence, occurrence: ExpandedOccurrence): ExpandedOccurrence =>
        startOf(occurrence, zone) > startOf(best, zone) ? occurrence : best,
      );
    }
    windowEnd = windowStart;
  }
  return undefined;
}

/**
 * The one occurrence a search shows for an event or series: the next one (or the one under way),
 * or, when it has none ahead, the last one before.
 * @param match The event and the rest of its series.
 * @param now The moment, in milliseconds since the epoch.
 * @param zone The zone the user sees the calendar in.
 * @returns Returns the occurrence, or `undefined` when it has none within ten years either way.
 */
export function nearestOccurrence(match: EventSearchMatch, now: number, zone: string): ExpandedOccurrence | undefined {
  return next(match, now, zone) ?? previous(match, now, zone);
}
