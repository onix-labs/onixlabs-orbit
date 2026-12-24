import type { UpdateStage } from './update-stage';

/**
 * How Orbit's own updates stand, for Settings › General.
 */
export interface UpdateStatus {
  readonly stage: UpdateStage;
  /** The newer version found, while it downloads, waits to go in, or failed. */
  readonly version?: string | undefined;
  /** What went wrong, or why this copy can't update itself, in words for the user. */
  readonly problem?: string | undefined;
  /** When Orbit last heard which version is the newest, as an ISO date. */
  readonly checkedAt?: string | undefined;
}
