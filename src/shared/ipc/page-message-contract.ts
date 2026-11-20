import type { ZodType } from 'zod';

import type { PageChannel } from './page-channel';

/**
 * A one-way message between the main process and a web page's preload, with the schema its payload
 * must match. Payloads from a page are untrusted until checked.
 */
export interface PageMessageContract<TPayload> {
  readonly channel: PageChannel;
  readonly payload: ZodType<TPayload>;
}
