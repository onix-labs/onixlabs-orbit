/**
 * A time to send or come back, as the lists show it: "Sat 21 Nov, 08:00".
 * @param iso The time, ISO 8601.
 * @returns Returns it for reading.
 */
export function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}
