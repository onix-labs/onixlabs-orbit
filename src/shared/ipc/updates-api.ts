import type { UpdateStatus } from '../updates/update-status';
import type { UpdateStatusListener } from '../updates/update-status-listener';
import type { Unsubscribe } from './unsubscribe';

/**
 * Orbit's updates of itself: how they stand, looking for one, and restarting into one.
 */
export interface UpdatesApi {
  getStatus(): Promise<UpdateStatus>;
  /** Looks for a newer version, and answers once that is known; one found goes on downloading. */
  check(): Promise<UpdateStatus>;
  /** Restarts Orbit into the downloaded update; answers `false` when none is ready. */
  restart(): Promise<boolean>;
  onChanged(listener: UpdateStatusListener): Unsubscribe;
}
