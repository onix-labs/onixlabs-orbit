import type { AppPath } from '../app-path';

/**
 * One entry in the side strip.
 */
export interface OrbitPart {
  readonly path: AppPath;
  readonly label: string;
  readonly icon: string;
}
