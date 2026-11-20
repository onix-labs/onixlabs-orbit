/**
 * How far a time zone is ahead of UTC at an instant, in milliseconds.
 * @param instant The instant.
 * @param timeZone The IANA time zone.
 * @returns Returns the offset.
 * @throws RangeError when the time zone is unknown.
 */
export function timeZoneOffset(instant: Date, timeZone: string): number {
  const parts: ReadonlyArray<Intl.DateTimeFormatPart> = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(instant);
  const value: (type: Intl.DateTimeFormatPartTypes) => number = (type: Intl.DateTimeFormatPartTypes): number =>
    Number(parts.find((part: Intl.DateTimeFormatPart): boolean => part.type === type)?.value ?? 0);
  const asUtc: number = Date.UTC(
    value('year'),
    value('month') - 1,
    value('day'),
    value('hour'),
    value('minute'),
    value('second'),
  );
  return asUtc - (instant.getTime() - instant.getMilliseconds());
}
