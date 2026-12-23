import type { BrowserProfile } from './browser-profile';

/**
 * Every browser profile, in the order they were made, and the one a window belongs to.
 */
export interface ProfilesState {
  readonly profiles: ReadonlyArray<BrowserProfile>;
  /** The profile of the window that is told. */
  readonly currentId: string;
}
