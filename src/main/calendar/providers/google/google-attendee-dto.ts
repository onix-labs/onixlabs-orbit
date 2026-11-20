/**
 * A guest of a Google event. Read loosely: fields Orbit doesn't know (a guest's comment, extra
 * guests) are kept, so writing the guest list back changes only what Orbit means to.
 */
export interface GoogleAttendeeDto {
  readonly email?: string | null | undefined;
  readonly displayName?: string | null | undefined;
  /** `needsAction`, `declined`, `tentative` or `accepted`. */
  readonly responseStatus?: string | null | undefined;
  readonly optional?: boolean | null | undefined;
  readonly self?: boolean | null | undefined;
  readonly resource?: boolean | null | undefined;
  readonly organizer?: boolean | null | undefined;
  readonly comment?: string | null | undefined;
}
