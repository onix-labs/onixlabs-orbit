/**
 * Microsoft Graph's delegated permission to read and change the user's mailbox settings: the
 * Outlook category list (for category colours), out-of-office replies and the like. Read and
 * change in one, so one consent serves both.
 */
export const mailboxSettingsScope: string = 'MailboxSettings.ReadWrite';
