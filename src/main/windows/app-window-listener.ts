import type { BrowserWindow } from 'electron';

/**
 * Receives each Orbit window as it opens.
 */
export type AppWindowListener = (window: BrowserWindow) => void;
