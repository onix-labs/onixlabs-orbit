import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { PageMessageContract } from '../page-message-contract';
import { PageChannel } from '../page-channel';

/**
 * Sent by a page's preload when the user pressed a key or the pointer in it. It carries nothing: the
 * main process takes the page from the sender, and the time from its own clock.
 */
export const pageActivatedContract: PageMessageContract<EmptyRequest> = {
  channel: PageChannel.Activated,
  payload: emptyRequestSchema,
};
