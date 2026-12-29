import * as z from 'zod';

import type { UnsentDraft } from '../../mail/unsent-draft';
import { unsentDraftSchema } from '../../mail/unsent-draft-schema';
import type { EmptyRequest } from '../empty-request';
import { emptyRequestSchema } from '../empty-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists the messages being written when Orbit last closed, to carry on with.
 */
export const listUnsentMailContract: InvokeContract<EmptyRequest, ReadonlyArray<UnsentDraft>> = {
  channel: IpcChannel.MailListUnsent,
  request: emptyRequestSchema,
  response: z.array(unsentDraftSchema).max(50),
};
