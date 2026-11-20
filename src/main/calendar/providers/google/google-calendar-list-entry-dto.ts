/**
 * The fields of a Google `CalendarListEntry` that Orbit reads.
 */
export interface GoogleCalendarListEntryDto {
  readonly id: string;
  readonly summary?: string | null | undefined;
  /** The user's own name for a calendar someone shared. */
  readonly summaryOverride?: string | null | undefined;
  /** `#RRGGBB`. */
  readonly backgroundColor?: string | null | undefined;
  /** `owner`, `writer`, `reader` or `freeBusyReader`. */
  readonly accessRole?: string | null | undefined;
  readonly primary?: boolean | null | undefined;
  readonly deleted?: boolean | null | undefined;
}
