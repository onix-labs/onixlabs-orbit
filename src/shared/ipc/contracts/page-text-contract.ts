import { pageTextSchema } from '../../browser/page-text-schema';
import type { PageText } from '../../browser/page-text';
import type { PageMessageContract } from '../page-message-contract';
import { PageChannel } from '../page-channel';

/**
 * A page's visible text, sent by its preload.
 */
export const pageTextContract: PageMessageContract<PageText> = {
  channel: PageChannel.Text,
  payload: pageTextSchema,
};
