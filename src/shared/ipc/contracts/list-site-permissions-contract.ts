import type { SitePermissionEntry } from '../../browser/site-permission-entry';
import { sitePermissionEntriesSchema } from '../../browser/site-permission-entries-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists the remembered answers to sites' permission requests.
 */
export const listSitePermissionsContract: InvokeContract<EmptyRequest, ReadonlyArray<SitePermissionEntry>> = {
  channel: IpcChannel.BrowserListSitePermissions,
  request: emptyRequestSchema,
  response: sitePermissionEntriesSchema,
};
