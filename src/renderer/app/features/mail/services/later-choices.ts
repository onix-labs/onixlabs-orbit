/**
 * Ready-made times for Send Later and Snooze, from now: later today, tomorrow morning, and Monday
 * morning (or the next Monday), each only while still ahead.
 * @param now The time.
 * @returns Returns the choices, as labels and ISO 8601 times.
 */
export function laterChoices(now: Date): ReadonlyArray<{ readonly label: string; readonly at: string }> {
  const at: (days: number, hour: number) => Date = (days: number, hour: number): Date => {
    const time: Date = new Date(now);
    time.setDate(time.getDate() + days);
    time.setHours(hour, 0, 0, 0);
    return time;
  };
  const untilMonday: number = (8 - now.getDay()) % 7 || 7;
  const choices: ReadonlyArray<readonly [string, Date]> = [
    ['Later today, 6 pm', at(0, 18)],
    ['Tomorrow morning, 8 am', at(1, 8)],
    ['Tomorrow afternoon, 1 pm', at(1, 13)],
    ['Monday morning, 8 am', at(untilMonday, 8)],
  ];
  return choices
    .filter(([, time]: readonly [string, Date]): boolean => time.getTime() > now.getTime() + 60_000)
    .map(([label, time]: readonly [string, Date]): { label: string; at: string } => ({
      label,
      at: time.toISOString(),
    }));
}
