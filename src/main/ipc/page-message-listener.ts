import type { PageMessage } from './page-message';

/**
 * Receives a raw message from a web page. The payload is untrusted until the registry checked it.
 */
export type PageMessageListener = (message: PageMessage, payload: unknown) => void;
