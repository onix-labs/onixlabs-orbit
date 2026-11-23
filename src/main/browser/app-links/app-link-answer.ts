/**
 * What the user said when asked whether a link may open in another app.
 */
export interface AppLinkAnswer {
  readonly open: boolean;
  /** Whether links for that app from that site open from now on without asking. */
  readonly always: boolean;
}
