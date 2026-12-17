/**
 * Graph's `dateTimeTimeZone`: a wall-clock time and the zone it is in (a Windows or IANA name).
 */
export interface GraphDateTimeZoneDto {
  readonly dateTime: string;
  readonly timeZone?: string | null | undefined;
}
