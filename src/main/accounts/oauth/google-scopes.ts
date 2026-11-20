/**
 * What Orbit asks a Google account for: who the user is, their Gmail and their calendars.
 */
export const googleScopes: ReadonlyArray<string> = [
  'openid',
  'email',
  'profile',
  'https://mail.google.com/',
  'https://www.googleapis.com/auth/calendar',
];
