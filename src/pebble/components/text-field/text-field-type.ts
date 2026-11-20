/**
 * What kind of text a {@link TextField} takes, which picks the native input type (and so the
 * keyboard, autofill and validation the browser offers).
 */
export enum TextFieldType {
  Text = 'text',
  Email = 'email',
  Password = 'password',
  Url = 'url',
  Search = 'search',
  Number = 'number',
  /** A day, as `YYYY-MM-DD`. */
  Date = 'date',
  /** A time of day, as `HH:MM`. */
  Time = 'time',
  /** A day and time on the computer's clock, as `YYYY-MM-DDTHH:MM`. */
  DateTimeLocal = 'datetime-local',
}
