import type { DockAppRequest } from './dock-app-request';

/**
 * Receives a request to bring a docked app forward, as when one of its notifications is clicked.
 */
export type DockAppRequestedListener = (request: DockAppRequest) => void;
