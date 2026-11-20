import type { AppPath } from './app-path';

/**
 * A part of Orbit that is planned but not built yet.
 */
export interface PlaceholderRoute {
  readonly path: AppPath;
  readonly title: string;
  readonly icon: string;
  readonly epic: string;
}
