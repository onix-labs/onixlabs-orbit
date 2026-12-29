import * as z from 'zod';

import type { ActionPolicyEntry } from '../../ai/action-policy-entry';
import { actionPolicyEntrySchema } from '../../ai/action-policy-entry-schema';
import type { SetPolicyRequest } from '../../ai/set-policy-request';
import { setPolicyRequestSchema } from '../../ai/set-policy-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Sets the user's rule for one action.
 */
export const setActionPolicyContract: InvokeContract<SetPolicyRequest, ReadonlyArray<ActionPolicyEntry>> = {
  channel: IpcChannel.AiSetPolicy,
  request: setPolicyRequestSchema,
  response: z.array(actionPolicyEntrySchema),
};
