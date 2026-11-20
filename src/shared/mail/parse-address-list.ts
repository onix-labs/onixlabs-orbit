import type { MailAddress } from './mail-address';

/**
 * Reads what the user typed in a To or Cc field: addresses separated by commas or semicolons,
 * each either `ada@example.com` or `Ada Lovelace <ada@example.com>`. Nothing is checked here; the
 * outgoing mail's schema refuses anything that is not an address.
 * @param input What was typed.
 * @returns Returns the addresses, in order.
 */
export function parseAddressList(input: string): ReadonlyArray<MailAddress> {
  return input
    .split(/[,;]/)
    .map((part: string): string => part.trim())
    .filter((part: string): boolean => part !== '')
    .map((part: string): MailAddress => {
      const named: RegExpExecArray | null = /^(.*)<([^<>]+)>$/.exec(part);
      if (named === null) {
        return { name: '', address: part };
      }
      return { name: (named[1] ?? '').trim().replace(/^"(.*)"$/, '$1'), address: (named[2] ?? '').trim() };
    });
}
