import type { BrowserProfile } from './browser-profile';

/**
 * A request about one profile.
 */
export type ProfileRequest = Pick<BrowserProfile, 'id'>;
