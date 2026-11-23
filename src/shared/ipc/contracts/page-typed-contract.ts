import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { PageMessageContract } from '../page-message-contract';
import { PageChannel } from '../page-channel';

/**
 * Sent once by a page's preload when the user first types into the page, so its tab never sleeps
 * and loses what was typed. It carries nothing: never what was typed.
 */
export const pageTypedContract: PageMessageContract<EmptyRequest> = {
  channel: PageChannel.Typed,
  payload: emptyRequestSchema,
};
