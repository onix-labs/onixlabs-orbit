const pattern: RegExp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;

/**
 * Reads an ISO 8601 instant with its offset, such as `2026-11-20T09:00:00.000Z`.
 * @param text The text.
 * @returns Returns milliseconds since the epoch, or `undefined` when the text is not an instant.
 */
export function parseInstant(text: string): number | undefined {
  if (!pattern.test(text)) {
    return undefined;
  }
  const value: number = Date.parse(text);
  return Number.isNaN(value) ? undefined : value;
}
