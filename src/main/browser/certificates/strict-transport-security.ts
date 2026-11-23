/**
 * Finds a response's `Strict-Transport-Security` header, whatever its case.
 * @param headers The response's headers, as Electron gives them.
 * @returns Returns the first value, or `undefined` when there is none.
 */
export function strictTransportSecurity(
  headers: Readonly<Record<string, ReadonlyArray<string>>> | undefined,
): string | undefined {
  for (const [name, values] of Object.entries(headers ?? {})) {
    if (name.toLowerCase() === 'strict-transport-security') {
      return values[0];
    }
  }
  return undefined;
}
