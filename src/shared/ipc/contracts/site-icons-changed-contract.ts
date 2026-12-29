import * as z from 'zod';

import type { SiteIcon } from '../../browser/site-icon';
import { siteIconSchema } from '../../browser/site-icon-schema';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Tells every window the kept site icons, each time one is added or changed.
 */
export const siteIconsChangedContract: EventContract<ReadonlyArray<SiteIcon>> = {
  channel: IpcChannel.BrowserSiteIconsChanged,
  payload: z.array(siteIconSchema),
};
