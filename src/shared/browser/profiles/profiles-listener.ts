import type { ProfilesState } from './profiles-state';

/**
 * Hears of the profiles each time one is made, changed or deleted.
 */
export type ProfilesListener = (state: ProfilesState) => void;
