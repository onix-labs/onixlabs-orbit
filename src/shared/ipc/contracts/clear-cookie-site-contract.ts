import type { CookieSite } from '../../browser/cookie-site';
import type { CookieSiteRequest } from '../../browser/cookie-site-request';
import { cookieSiteRequestSchema, cookieSitesSchema } from '../../browser/cookie-site-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Clears a site's cookies and stored data in ordinary windows, and answers with the sites left.
 */
export const clearCookieSiteContract: InvokeContract<CookieSiteRequest, ReadonlyArray<CookieSite>> = {
  channel: IpcChannel.BrowserClearCookieSite,
  request: cookieSiteRequestSchema,
  response: cookieSitesSchema,
};
