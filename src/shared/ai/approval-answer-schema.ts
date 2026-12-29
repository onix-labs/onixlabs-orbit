import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ApprovalAnswer } from './approval-answer';
import { ApprovalDecision } from './approval-decision';
import { approvalIdSchema } from './approval-id-schema';

/**
 * Checks an {@link ApprovalAnswer}.
 */
export const approvalAnswerSchema: ZodType<ApprovalAnswer> = z.strictObject({
  id: approvalIdSchema,
  decision: z.enum(ApprovalDecision),
});
