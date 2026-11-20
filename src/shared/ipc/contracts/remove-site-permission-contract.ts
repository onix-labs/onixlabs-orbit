import type { SitePermissionEntry } from '../../browser/site-permission-entry';
import { sitePermissionEntriesSchema } from '../../browser/site-permission-entries-schema';
import { sitePermissionKeySchema } from '../../browser/site-permission-key-schema';
import type { SitePermissionKey } from '../../browser/site-permission-key';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Forgets a remembered answer, so the site asks again. Answers with the rest.
 */
export const removeSitePermissionContract: InvokeContract<SitePermissionKey, ReadonlyArray<SitePermissionEntry>> = {
  channel: IpcChannel.BrowserRemoveSitePermission,
  request: sitePermissionKeySchema,
  response: sitePermissionEntriesSchema,
};
