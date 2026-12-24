import type { UpdateStatus } from './update-status';

/**
 * Hears how Orbit's updates stand each time that changes.
 */
export type UpdateStatusListener = (status: UpdateStatus) => void;
