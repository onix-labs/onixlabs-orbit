/**
 * When a Google event starts or ends: a `date` for an all-day event, else a `dateTime` (RFC 3339
 * with an offset), with the IANA zone it was planned in.
 */
export interface GoogleEventTimeDto {
  readonly date?: string | null | undefined;
  readonly dateTime?: string | null | undefined;
  readonly timeZone?: string | null | undefined;
}
