import type { PageMessage } from './page-message';

/**
 * Receives a message from a web page whose payload matched its contract.
 */
export type PageMessageHandler<TPayload> = (payload: TPayload, message: PageMessage) => void;
