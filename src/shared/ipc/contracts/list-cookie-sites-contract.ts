import type { CookieSite } from '../../browser/cookie-site';
import { cookieSitesSchema } from '../../browser/cookie-site-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists the sites the browser (its ordinary windows) keeps cookies for, each with how many.
 */
export const listCookieSitesContract: InvokeContract<EmptyRequest, ReadonlyArray<CookieSite>> = {
  channel: IpcChannel.BrowserListCookieSites,
  request: emptyRequestSchema,
  response: cookieSitesSchema,
};
