/**
 * Writes a length of time as an iCalendar DURATION (`-PT15M`, `P1D`).
 * @param seconds The duration in seconds (negative before).
 * @returns Returns the value.
 */
export function formatIcsDuration(seconds: number): string {
  const sign: string = seconds < 0 ? '-' : '';
  let rest: number = Math.abs(Math.round(seconds));
  const days: number = Math.floor(rest / 86_400);
  rest -= days * 86_400;
  const hours: number = Math.floor(rest / 3600);
  rest -= hours * 3600;
  const minutes: number = Math.floor(rest / 60);
  const secs: number = rest - minutes * 60;
  const time: string =
    (hours > 0 ? `${String(hours)}H` : '') +
    (minutes > 0 ? `${String(minutes)}M` : '') +
    (secs > 0 ? `${String(secs)}S` : '');
  if (days === 0 && time === '') {
    return 'PT0S';
  }
  return `${sign}P${days > 0 ? `${String(days)}D` : ''}${time === '' ? '' : `T${time}`}`;
}
