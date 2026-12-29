import * as z from 'zod';

import type { PageMessageContract } from '../page-message-contract';
import { PageChannel } from '../page-channel';

/** Page to main process: the user pressed the mouse's back or forward button in the page. */
export interface PageHistoryButton {
  readonly isBack: boolean;
}

export const pageHistoryButtonContract: PageMessageContract<PageHistoryButton> = {
  channel: PageChannel.HistoryButton,
  payload: z.strictObject({ isBack: z.boolean() }),
};
