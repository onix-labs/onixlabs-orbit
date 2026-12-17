import { mailboxSettingsScope } from './mailbox-settings-scope';

/**
 * Scopes Orbit began asking Microsoft for after accounts were already connected. Each is asked for
 * at sign-in, but a refresh names it only once the account granted it: Microsoft refuses a refresh
 * that names a scope never consented to (AADSTS65001), which would sign the account out. Accounts
 * without one keep working, and Settings offers to reconnect so the user can grant it.
 */
export const microsoftLaterScopes: ReadonlyArray<string> = [mailboxSettingsScope];
