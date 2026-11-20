import type { BrowserState } from './browser-state';

/**
 * Receives a window's tabs each time they change.
 */
export type BrowserStateListener = (state: BrowserState) => void;
