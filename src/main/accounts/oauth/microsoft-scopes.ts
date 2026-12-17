import { microsoftLaterScopes } from './microsoft-later-scopes';

/**
 * What Orbit asks a Microsoft account for: staying signed in, who the user is, their mail (read,
 * change and send), their calendars, their to-dos and their mailbox settings (the Outlook category
 * list, and out-of-office replies). One sign-in serves mail, calendar and to-dos.
 */
export const microsoftScopes: ReadonlyArray<string> = [
  'offline_access',
  'openid',
  'profile',
  'email',
  'User.Read',
  'Mail.ReadWrite',
  'Mail.Send',
  'Calendars.ReadWrite',
  'Tasks.ReadWrite',
  ...microsoftLaterScopes,
];
