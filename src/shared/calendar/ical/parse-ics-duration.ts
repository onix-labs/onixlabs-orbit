const pattern: RegExp = /^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/;

/**
 * Reads an iCalendar DURATION (`PT15M`, `-PT1H`, `P1D`, `P2W`).
 * @param value The value.
 * @returns Returns the duration in seconds (negative before), or `undefined` when it is not one.
 */
export function parseIcsDuration(value: string): number | undefined {
  const match: RegExpExecArray | null = pattern.exec(value.trim().toUpperCase());
  if (match === null || value.trim().toUpperCase() === 'P' || value.trim().toUpperCase() === 'PT') {
    return undefined;
  }
  const weeks: number = Number(match[2] ?? '0');
  const days: number = Number(match[3] ?? '0');
  const hours: number = Number(match[4] ?? '0');
  const minutes: number = Number(match[5] ?? '0');
  const seconds: number = Number(match[6] ?? '0');
  const total: number = (((weeks * 7 + days) * 24 + hours) * 60 + minutes) * 60 + seconds;
  return match[1] === '-' ? -total : total;
}
