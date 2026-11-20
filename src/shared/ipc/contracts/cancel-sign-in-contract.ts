import { doneSchema } from '../done-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Stops the sign-in that is waiting for the browser. Answers `false` when none was.
 */
export const cancelSignInContract: InvokeContract<EmptyRequest, boolean> = {
  channel: IpcChannel.AccountsCancelSignIn,
  request: emptyRequestSchema,
  response: doneSchema,
};
