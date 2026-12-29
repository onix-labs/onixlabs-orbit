import * as z from 'zod';

import type { TabListing } from '../../browser/tab-listing';
import { tabListingSchema } from '../../browser/tab-listing-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists the tabs tab search finds among: every ordinary window's, and the asking window's own (a
 * private window's tabs are never listed in another window).
 */
export const listEveryTabContract: InvokeContract<EmptyRequest, ReadonlyArray<TabListing>> = {
  channel: IpcChannel.BrowserListEveryTab,
  request: emptyRequestSchema,
  response: z.array(tabListingSchema).max(10_000),
};
