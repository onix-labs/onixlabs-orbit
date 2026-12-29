import * as z from 'zod';
import type { ZodType } from 'zod';

import { aiConnectionIdSchema } from './ai-connection-id-schema';
import { orbitPartNameSchema } from './orbit-part-name-schema';
import type { UpdateAgentRequest } from './update-agent-request';

/**
 * Checks an {@link UpdateAgentRequest}.
 */
export const updateAgentRequestSchema: ZodType<UpdateAgentRequest> = z.strictObject({
  part: orbitPartNameSchema,
  enabled: z.boolean(),
  connectionId: z.union([aiConnectionIdSchema, z.undefined()]),
  model: z.union([z.string().trim().min(1).max(200), z.undefined()]),
  backgroundModel: z.union([z.string().trim().min(1).max(200), z.undefined()]),
});
