import type { MailboxSettingsProvider } from './mailbox-settings-provider';

/**
 * A change made through an account's provider.
 */
export type MailboxSettingsChange = (provider: MailboxSettingsProvider) => Promise<void>;
