/**
 * An event's organiser or creator, as Google sends it.
 */
export interface GooglePersonDto {
  readonly email?: string | null | undefined;
  readonly displayName?: string | null | undefined;
  /** This is the signed-in user. */
  readonly self?: boolean | null | undefined;
}
