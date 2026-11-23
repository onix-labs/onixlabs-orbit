import type { PageMessage } from './page-message';

/**
 * Answers a raw question from a web page, which waits for the answer. The payload is untrusted until
 * the registry checked it.
 */
export type PageQuestionListener = (message: PageMessage, payload: unknown) => Promise<unknown>;
