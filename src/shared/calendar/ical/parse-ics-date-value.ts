import { daysInMonth } from '../time/days-in-month';
import type { IcsDateValue } from './ics-date-value';
import type { IcsParameters } from './ics-parameters';

const pattern: RegExp = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/;

/**
 * Reads a DATE or DATE-TIME value (`20261120`, `20261120T090000`, `20261120T090000Z`).
 * @param value The value.
 * @param parameters The property's parameters, for VALUE and TZID.
 * @returns Returns the value, or `undefined` when it is not a date.
 */
export function parseIcsDateValue(value: string, parameters: IcsParameters): IcsDateValue | undefined {
  const match: RegExpExecArray | null = pattern.exec(value.trim());
  if (match === null) {
    return undefined;
  }
  const year: number = Number(match[1]);
  const month: number = Number(match[2]);
  const day: number = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    return undefined;
  }
  const isDate: boolean = match[4] === undefined || parameters['VALUE']?.toUpperCase() === 'DATE';
  const hour: number = isDate ? 0 : Number(match[4]);
  const minute: number = isDate ? 0 : Number(match[5]);
  const second: number = isDate ? 0 : Number(match[6] ?? '0');
  if (hour > 23 || minute > 59 || second > 60) {
    return undefined;
  }
  return {
    isDate,
    wall: { year, month, day, hour, minute, second: Math.min(second, 59) },
    isUtc: !isDate && match[7] === 'Z',
    timeZoneId: isDate ? undefined : parameters['TZID'],
  };
}
