import type { LoadOlderRequest } from '../../mail/load-older-request';
import { loadOlderRequestSchema } from '../../mail/load-older-request-schema';
import type { LoadOlderResult } from '../../mail/load-older-result';
import { loadOlderResultSchema } from '../../mail/load-older-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Fetches a page of older mail, as the user scrolls to the end of what is kept.
 */
export const loadOlderMailContract: InvokeContract<LoadOlderRequest, LoadOlderResult> = {
  channel: IpcChannel.MailLoadOlder,
  request: loadOlderRequestSchema,
  response: loadOlderResultSchema,
};
