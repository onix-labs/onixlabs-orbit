/**
 * One reminder of a Google event or calendar.
 */
export interface GoogleReminderDto {
  /** `popup` or `email`. */
  readonly method?: string | null | undefined;
  readonly minutes: number;
}
