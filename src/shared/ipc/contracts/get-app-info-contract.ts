import { appInfoSchema } from '../../models/app-info-schema';
import type { AppInfo } from '../../models/app-info';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads the facts about the running app.
 */
export const getAppInfoContract: InvokeContract<EmptyRequest, AppInfo> = {
  channel: IpcChannel.AppGetInfo,
  request: emptyRequestSchema,
  response: appInfoSchema,
};
