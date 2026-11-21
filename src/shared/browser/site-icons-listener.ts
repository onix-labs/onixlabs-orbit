import type { SiteIcon } from './site-icon';

/**
 * Receives every kept site icon each time one is added or changed.
 */
export type SiteIconsListener = (icons: ReadonlyArray<SiteIcon>) => void;
