import type {
  OtherBrowserImportRequest,
  OtherBrowserImportResult,
  OtherBrowserProfile,
} from '../../browser/other-browser-profile';
import {
  otherBrowserImportRequestSchema,
  otherBrowserImportResultSchema,
  otherBrowserProfilesSchema,
} from '../../browser/other-browser-profile-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/** Lists the other browsers' profiles found on this computer. */
export const listOtherBrowsersContract: InvokeContract<EmptyRequest, ReadonlyArray<OtherBrowserProfile>> = {
  channel: IpcChannel.BrowserListOtherBrowsers,
  request: emptyRequestSchema,
  response: otherBrowserProfilesSchema,
};

/** Imports bookmarks and history from one of them, by the id the list gave it. */
export const importOtherBrowserContract: InvokeContract<OtherBrowserImportRequest, OtherBrowserImportResult> = {
  channel: IpcChannel.BrowserImportOtherBrowser,
  request: otherBrowserImportRequestSchema,
  response: otherBrowserImportResultSchema,
};
