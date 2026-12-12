/**
 * A busy span in Google's `freeBusy` answer, as RFC 3339 times.
 */
export interface GoogleBusyDto {
  readonly start: string;
  readonly end: string;
}
