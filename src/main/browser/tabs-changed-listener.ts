import type { BrowserState } from '@shared/browser/browser-state';

/**
 * Receives a window's tabs each time they change.
 */
export type TabsChangedListener = (state: BrowserState) => void;
