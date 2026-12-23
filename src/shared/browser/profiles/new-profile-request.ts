import type { BrowserProfile } from './browser-profile';

/**
 * A profile to make.
 */
export type NewProfileRequest = Pick<BrowserProfile, 'name' | 'color'>;
