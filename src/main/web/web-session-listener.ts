import type { WebSessionEntry } from './web-session-entry';

/**
 * Receives each web session as it is registered, including those registered before it listened.
 */
export type WebSessionListener = (entry: WebSessionEntry) => void;
