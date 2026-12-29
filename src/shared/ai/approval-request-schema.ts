import * as z from 'zod';
import type { ZodType } from 'zod';

import { actionEffectSchema } from './action-effect-schema';
import { approvalIdSchema } from './approval-id-schema';
import type { ApprovalRequest } from './approval-request';
import { conversationIdSchema } from './conversation-id-schema';
import { orbitPartNameSchema } from './orbit-part-name-schema';

/**
 * Checks an {@link ApprovalRequest}.
 */
export const approvalRequestSchema: ZodType<ApprovalRequest> = z.object({
  id: approvalIdSchema,
  agent: orbitPartNameSchema,
  conversationId: z.union([conversationIdSchema, z.undefined()]),
  actionName: z.string(),
  actionTitle: z.string(),
  effect: actionEffectSchema,
  input: z.string(),
  reasons: z.array(z.string()),
  agentNote: z.string(),
  followsUntrusted: z.boolean(),
  canApproveForConversation: z.boolean(),
  requestedAt: z.string(),
  expiresAt: z.string(),
});
