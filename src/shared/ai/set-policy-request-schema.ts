import * as z from 'zod';
import type { ZodType } from 'zod';

import { ActionPolicy } from './action-policy';
import type { SetPolicyRequest } from './set-policy-request';

/**
 * Checks a {@link SetPolicyRequest}.
 */
export const setPolicyRequestSchema: ZodType<SetPolicyRequest> = z.strictObject({
  name: z.string().min(1).max(200),
  policy: z.union([z.enum(ActionPolicy), z.undefined()]),
});
