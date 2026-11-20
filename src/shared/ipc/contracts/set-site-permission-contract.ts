import type { SitePermissionEntry } from '../../browser/site-permission-entry';
import { sitePermissionEntriesSchema } from '../../browser/site-permission-entries-schema';
import { sitePermissionEntrySchema } from '../../browser/site-permission-entry-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Changes a remembered answer. Answers with all of them.
 */
export const setSitePermissionContract: InvokeContract<SitePermissionEntry, ReadonlyArray<SitePermissionEntry>> = {
  channel: IpcChannel.BrowserSetSitePermission,
  request: sitePermissionEntrySchema,
  response: sitePermissionEntriesSchema,
};
