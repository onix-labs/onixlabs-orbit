import * as z from 'zod';

import { PageChannel } from '../page-channel';
import type { PageMessageContract } from '../page-message-contract';
import type { PageHistoryButton } from './page-history-button-contract';

/** Page to main process: the user swiped sideways with two fingers, to go back or forward. */
export const pageHistorySwipeContract: PageMessageContract<PageHistoryButton> = {
  channel: PageChannel.HistorySwipe,
  payload: z.strictObject({ isBack: z.boolean() }),
};
