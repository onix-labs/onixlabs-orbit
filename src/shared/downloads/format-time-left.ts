/**
 * Writes how long a download has left, rounded the way people say it: "a few seconds left",
 * "5 minutes left", "2 hours left".
 * @param seconds The time left.
 * @returns Returns the time left for people to read.
 */
export function formatTimeLeft(seconds: number): string {
  if (seconds < 10) {
    return 'a few seconds left';
  }
  if (seconds < 60) {
    return `${String(Math.round(seconds))} seconds left`;
  }
  const minutes: number = Math.round(seconds / 60);
  if (minutes < 60) {
    return minutes === 1 ? '1 minute left' : `${String(minutes)} minutes left`;
  }
  const hours: number = Math.round(seconds / 3600);
  return hours === 1 ? '1 hour left' : `${String(hours)} hours left`;
}
