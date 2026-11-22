import { TimedReminderDefault } from './timed-reminder-default';

const defaults: ReadonlySet<string> = new Set<string>(Object.values(TimedReminderDefault));

/**
 * Checks that a value names a default reminder for timed to-dos.
 * @param value The value.
 * @returns Returns `true` when it does.
 */
export function isTimedReminderDefault(value: string): value is TimedReminderDefault {
  return defaults.has(value);
}
