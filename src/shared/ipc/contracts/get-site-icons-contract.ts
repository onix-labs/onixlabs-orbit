import * as z from 'zod';

import type { SiteIcon } from '../../browser/site-icon';
import { siteIconSchema } from '../../browser/site-icon-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads every kept site icon, for bookmarks to show.
 */
export const getSiteIconsContract: InvokeContract<EmptyRequest, ReadonlyArray<SiteIcon>> = {
  channel: IpcChannel.BrowserGetSiteIcons,
  request: emptyRequestSchema,
  response: z.array(siteIconSchema),
};
