// Deliberately simple: one @, something either side, a dot in the domain and no spaces or angle
// brackets. The provider checks the rest; this only stops typing mistakes and header injection.
const emailAddress: RegExp = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/;

/**
 * Checks that a value looks like an email address.
 * @param value The value.
 * @returns Returns `true` when it does.
 */
export function isEmailAddress(value: string): boolean {
  return value.length <= 320 && emailAddress.test(value);
}
