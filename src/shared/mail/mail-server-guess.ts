import type { MailServerSettings } from './mail-server-settings';

/**
 * The servers Orbit suggests for an address, and whether it knows them rather than guessing.
 */
export interface MailServerGuess {
  readonly settings: MailServerSettings;
  readonly isKnown: boolean;
}
