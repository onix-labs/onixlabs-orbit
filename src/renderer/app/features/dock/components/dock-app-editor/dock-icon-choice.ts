import type { DockIconSource } from '@shared/dock/dock-icon-source';

/**
 * One of the icons the app editor offers: the site's app icon, its favicon, or the user's picture.
 */
export interface DockIconChoice {
  readonly source: DockIconSource;
  readonly label: string;
  /** What it looks like, when known; the app's initial shows otherwise. */
  readonly iconUrl: string | undefined;
  /** A word on it, such as that it is the same as the favicon. */
  readonly note: string | undefined;
  /** Whether it can be chosen: the user's picture can't until there is one. */
  readonly isAvailable: boolean;
}
