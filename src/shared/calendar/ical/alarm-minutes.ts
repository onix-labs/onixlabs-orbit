import type { IcsComponent } from './ics-component';
import type { IcsProperty } from './ics-property';
import { parseIcsDuration } from './parse-ics-duration';

/**
 * How long before its event's start a VALARM goes off, when it is a reminder Orbit shows: one set
 * relative to the start, at or before it, that pops up or sounds. Email alarms and those at a fixed
 * time, after the start or relative to the end are kept as the server has them but not shown.
 * @param alarm The component.
 * @returns Returns the minutes, or `undefined` when it isn't such a reminder.
 */
export function alarmMinutes(alarm: IcsComponent): number | undefined {
  if (alarm.name !== 'VALARM') {
    return undefined;
  }
  const action: string =
    alarm.properties.find((property: IcsProperty): boolean => property.name === 'ACTION')?.value.toUpperCase() ?? '';
  // An email alarm is the server's to send; Orbit shows those that pop up or sound.
  if (action === 'EMAIL') {
    return undefined;
  }
  const trigger: IcsProperty | undefined = alarm.properties.find(
    (property: IcsProperty): boolean => property.name === 'TRIGGER',
  );
  if (trigger === undefined || trigger.parameters['VALUE']?.toUpperCase() === 'DATE-TIME') {
    return undefined;
  }
  const seconds: number | undefined = parseIcsDuration(trigger.value);
  if (seconds === undefined || seconds > 0 || trigger.parameters['RELATED']?.toUpperCase() === 'END') {
    return undefined;
  }
  return Math.round(-seconds / 60);
}
