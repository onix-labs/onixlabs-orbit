import type { IcsParameters } from './ics-parameters';

/**
 * One content line of an iCalendar file: `DTSTART;TZID=Europe/London:20261120T090000`. The value is
 * kept as written (still escaped), because what escaping means depends on the property.
 */
export interface IcsProperty {
  readonly name: string;
  readonly parameters: IcsParameters;
  readonly value: string;
}
