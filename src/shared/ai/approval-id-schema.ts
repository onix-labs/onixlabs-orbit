import * as z from 'zod';
import type { ZodType } from 'zod';

import { isApprovalId } from './is-approval-id';
import type { ApprovalId } from './approval-id';

/**
 * Checks a {@link ApprovalId}.
 */
export const approvalIdSchema: ZodType<ApprovalId> = z.custom<ApprovalId>(isApprovalId, {
  message: 'Not an approval request id.',
});
