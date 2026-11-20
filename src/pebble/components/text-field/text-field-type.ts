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
  Date = 'date',
  Time = 'time',
}
