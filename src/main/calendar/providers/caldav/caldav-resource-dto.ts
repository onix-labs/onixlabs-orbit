/**
 * One `<d:response>` of a multistatus, reduced to what Orbit reads.
 */
export interface CalDavResourceDto {
  readonly href: string;
  readonly status: number;
  readonly etag?: string | undefined;
  readonly displayName?: string | undefined;
  readonly isCalendar: boolean;
  readonly supportsEvents: boolean;
  readonly canWrite: boolean;
  readonly color?: string | undefined;
  readonly ctag?: string | undefined;
  readonly calendarData?: string | undefined;
  readonly principalHref?: string | undefined;
  readonly calendarHomeHref?: string | undefined;
}
