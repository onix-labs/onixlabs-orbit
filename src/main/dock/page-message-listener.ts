import type { PageMessage } from './page-message';

/**
 * Receives one-way messages from web pages on a channel.
 */
export type PageMessageListener = (message: PageMessage) => void;
