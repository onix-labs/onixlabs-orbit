/**
 * A zone's short name at an instant, as the user's locale writes it ("GMT", "EST", "GMT+5:30").
 * @param instant Milliseconds since the epoch (the name can change with daylight saving).
 * @param timeZone An IANA time zone.
 * @returns Returns the name, or the zone's own id when the runtime gives none.
 */
export function zoneAbbreviation(instant: number, timeZone: string): string {
  const parts: ReadonlyArray<Intl.DateTimeFormatPart> = new Intl.DateTimeFormat(undefined, {
    timeZone,
    timeZoneName: 'short',
  }).formatToParts(instant);
  return parts.find((part: Intl.DateTimeFormatPart): boolean => part.type === 'timeZoneName')?.value ?? timeZone;
}
