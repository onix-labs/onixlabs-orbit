const known: Map<string, boolean> = new Map<string, boolean>();

/**
 * Checks that a name is an IANA time zone this runtime knows, such as `Europe/London`.
 * @param name The name.
 * @returns Returns `true` when it is.
 */
export function isTimeZone(name: string): boolean {
  const cached: boolean | undefined = known.get(name);
  if (cached !== undefined) {
    return cached;
  }
  let valid: boolean = name.trim() !== '';
  if (valid) {
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: name }).format(0);
    } catch {
      valid = false;
    }
  }
  known.set(name, valid);
  return valid;
}
