import type { MailAddress } from './mail-address';

/**
 * Writes addresses back as the user would type them, the reverse of `parseAddressList`.
 * @param addresses The addresses.
 * @returns Returns them, separated by commas.
 */
export function formatAddressList(addresses: ReadonlyArray<MailAddress>): string {
  return addresses
    .map((address: MailAddress): string =>
      address.name === '' ? address.address : `${address.name.replace(/[<>",;]/g, '')} <${address.address}>`,
    )
    .join(', ');
}
