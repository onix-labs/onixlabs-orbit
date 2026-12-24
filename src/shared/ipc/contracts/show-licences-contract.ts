import { doneSchema } from '../done-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Opens the folder with Orbit's licence and those of the software it is built on. Answers `false` when
 * it could not be opened.
 */
export const showLicencesContract: InvokeContract<EmptyRequest, boolean> = {
  channel: IpcChannel.AppShowLicences,
  request: emptyRequestSchema,
  response: doneSchema,
};
