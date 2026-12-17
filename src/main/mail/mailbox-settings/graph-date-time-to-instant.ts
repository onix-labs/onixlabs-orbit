import type { CivilDateTime } from '@shared/calendar/time/civil-date-time';
import { ianaTimeZoneFor } from '@shared/calendar/time/iana-time-zone-for';
import { instantFromZoned } from '@shared/calendar/time/instant-from-zoned';

import type { GraphDateTimeZoneDto } from '../graph/dto/graph-date-time-zone-dto';

const wallClock: RegExp = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/;

/**
 * The instant a Graph `dateTimeTimeZone` names. Its zone may be a Windows name (Outlook's mailbox
 * zone) or IANA; a zone Orbit doesn't know is read as UTC.
 * @param value Graph's value.
 * @returns Returns the instant as an ISO 8601 string, or `undefined` when it can't be read.
 */
export function graphDateTimeToInstant(value: GraphDateTimeZoneDto | null | undefined): string | undefined {
  const match: RegExpExecArray | null = value === null || value === undefined ? null : wallClock.exec(value.dateTime);
  if (value === null || value === undefined || match === null) {
    return undefined;
  }
  const wall: CivilDateTime = {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
    hour: Number(match[4]),
    minute: Number(match[5]),
    second: Number(match[6] ?? '0'),
  };
  const zone: string = ianaTimeZoneFor(value.timeZone ?? undefined) ?? 'UTC';
  const instant: number = instantFromZoned(wall, zone);
  return Number.isFinite(instant) ? new Date(instant).toISOString() : undefined;
}
