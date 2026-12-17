import { gmailSettingsScope } from './gmail-settings-scope';

/**
 * Scopes Orbit began asking Google for after accounts were already connected. Google's refresh
 * never names scopes, so an account without one stays signed in; only the changes that need it
 * are refused, and Settings offers to reconnect so the user can grant it.
 */
export const googleLaterScopes: ReadonlyArray<string> = [gmailSettingsScope];
