import type { Session } from 'electron';

import type { WebSessionEntry } from './web-session-entry';

/**
 * Receives a web session: each as it is registered (including those registered before it
 * listened), or each as it is unregistered.
 */
export type WebSessionListener<TSession = Session> = (entry: WebSessionEntry<TSession>) => void;
