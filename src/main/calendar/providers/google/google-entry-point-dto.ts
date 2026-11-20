/**
 * One way into a Google event's conference (a Meet link, a phone number).
 */
export interface GoogleEntryPointDto {
  /** `video`, `phone`, `sip` or `more`. */
  readonly entryPointType?: string | null | undefined;
  readonly uri?: string | null | undefined;
}
