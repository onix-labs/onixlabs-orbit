import { normalizeHostPattern } from './normalize-host-pattern';

// One label of a host name: letters, digits and inner hyphens.
const label: string = '[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?';
const pattern: RegExp = new RegExp(`^(?:\\*\\.)?${label}(?:\\.${label})*$`);

/**
 * Checks a site's host pattern: a host name (`web.whatsapp.com`), or `*.` and a domain
 * (`*.example.com`) for the domain and its subdomains. No scheme, port, path or other wildcard.
 * @param text The pattern.
 * @returns Returns `true` when it is one.
 */
export function isHostPattern(text: string): boolean {
  const normalized: string = normalizeHostPattern(text);
  return normalized.length <= 253 && pattern.test(normalized);
}
