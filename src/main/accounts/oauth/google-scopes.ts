import { googleLaterScopes } from './google-later-scopes';

/**
 * What Orbit asks a Google account for: who the user is, their Gmail, their calendars, and
 * Gmail's basic settings (out-of-office replies and filters).
 */
export const googleScopes: ReadonlyArray<string> = [
  'openid',
  'email',
  'profile',
  'https://mail.google.com/',
  // The narrowest scopes Google Calendar offers for what Orbit does: list the calendars, and read
  // and change their events. Orbit never edits the calendar list or a calendar's own settings.
  'https://www.googleapis.com/auth/calendar.calendarlist.readonly',
  'https://www.googleapis.com/auth/calendar.events',
  ...googleLaterScopes,
];
