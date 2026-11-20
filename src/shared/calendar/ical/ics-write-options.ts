/**
 * How {@link writeIcsCalendar} writes a file.
 */
export interface IcsWriteOptions {
  /** `REQUEST`, `REPLY` or `PUBLISH`; omitted for CalDAV objects, which must not carry one. */
  readonly method?: string | undefined;
  /** Now, for DTSTAMP. */
  readonly now: number;
  /** The calendar's name, for exports. */
  readonly calendarName?: string | undefined;
}
