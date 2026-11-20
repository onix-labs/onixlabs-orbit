import type { PageViewState } from './page-view-state';

/**
 * Receives a page's state each time it changes.
 */
export type PageViewListener = (state: PageViewState) => void;
