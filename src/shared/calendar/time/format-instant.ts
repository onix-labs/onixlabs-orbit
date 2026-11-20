/**
 * Writes an instant as ISO 8601 in UTC, the form Orbit stores and sends instants in.
 * @param instant Milliseconds since the epoch.
 * @returns Returns the text, such as `2026-11-20T09:00:00.000Z`.
 */
export function formatInstant(instant: number): string {
  return new Date(instant).toISOString();
}
