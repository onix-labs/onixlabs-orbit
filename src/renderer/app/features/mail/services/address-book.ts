import type { MailAddress } from '@shared/mail/mail-address';

/**
 * Where an address field finds people to suggest as the user types.
 */
export interface AddressBook {
  /**
   * @param query What was typed.
   * @returns Returns people to suggest, most likely first; none when it can't say.
   */
  suggestAddresses(query: string): Promise<ReadonlyArray<MailAddress>>;
}
