/**
 * What Orbit does with one of Chromium's permission requests. Ported from Neo.
 */
export enum PermissionHandlingKind {
  /** Harmless, or part of what the user just did: granted without asking. */
  Allow = 'allow',
  /** Never offered: hardware devices and anything Orbit doesn't know. */
  Deny = 'deny',
  /** The user decides, once per site. */
  Ask = 'ask',
}
