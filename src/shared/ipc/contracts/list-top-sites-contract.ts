import * as z from 'zod';
import type { ZodType } from 'zod';

import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/** A page visited often, for the new tab page. */
export interface TopSite {
  readonly url: string;
  readonly title: string;
}

const topSitesSchema: ZodType<ReadonlyArray<TopSite>> = z
  .array(z.strictObject({ url: z.string().max(8192), title: z.string().max(1000) }))
  .max(50);

/** The pages visited most, for the new tab page; none in a private window. */
export const listTopSitesContract: InvokeContract<EmptyRequest, ReadonlyArray<TopSite>> = {
  channel: IpcChannel.BrowserListTopSites,
  request: emptyRequestSchema,
  response: topSitesSchema,
};
