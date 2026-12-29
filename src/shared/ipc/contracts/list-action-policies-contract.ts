import * as z from 'zod';

import type { ActionPolicyEntry } from '../../ai/action-policy-entry';
import { actionPolicyEntrySchema } from '../../ai/action-policy-entry-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists every action and the user's rule for it.
 */
export const listActionPoliciesContract: InvokeContract<EmptyRequest, ReadonlyArray<ActionPolicyEntry>> = {
  channel: IpcChannel.AiListPolicies,
  request: emptyRequestSchema,
  response: z.array(actionPolicyEntrySchema),
};
