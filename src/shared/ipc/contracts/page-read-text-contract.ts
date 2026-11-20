import { readTextRequestSchema } from '../../browser/read-text-request-schema';
import type { ReadTextRequest } from '../../browser/read-text-request';
import type { PageMessageContract } from '../page-message-contract';
import { PageChannel } from '../page-channel';

/**
 * Asks a page's preload for the page's visible text.
 */
export const pageReadTextContract: PageMessageContract<ReadTextRequest> = {
  channel: PageChannel.ReadText,
  payload: readTextRequestSchema,
};
