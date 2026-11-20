import type { DockState } from './dock-state';

/**
 * Receives the dock each time it changes.
 */
export type DockStateListener = (state: DockState) => void;
