import type { ProfileColor } from './profile-color';

/**
 * A browser profile: its own cookies and sign-ins, history, bookmarks, saved passwords and answers
 * to sites, kept apart from every other profile's.
 */
export interface BrowserProfile {
  readonly id: string;
  readonly name: string;
  readonly color: ProfileColor;
}
