import type { ProfilesState } from './profiles-state';

/**
 * The profiles after a change was asked for, and why it wasn't made, when it wasn't.
 */
export interface ProfileChangeResult {
  readonly state: ProfilesState;
  readonly problem?: string | undefined;
}
