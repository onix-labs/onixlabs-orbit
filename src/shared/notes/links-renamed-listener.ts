import type { LinksRenamed } from './links-renamed';

/**
 * Hears that a rename brought the links to a note up to date.
 */
export type LinksRenamedListener = (renamed: LinksRenamed) => void;
