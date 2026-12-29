import * as z from 'zod';
import type { ZodType } from 'zod';

import { aiConnectionIdSchema } from './ai-connection-id-schema';
import { apiKeySchema } from './api-key-schema';
import { baseUrlSchema } from './base-url-schema';
import { modelNamesSchema } from './model-names-schema';
import type { UpdateConnectionRequest } from './update-connection-request';

/**
 * Checks an {@link UpdateConnectionRequest}.
 */
export const updateConnectionRequestSchema: ZodType<UpdateConnectionRequest> = z.strictObject({
  id: aiConnectionIdSchema,
  label: z.string().trim().min(1).max(100),
  baseUrl: baseUrlSchema,
  apiKey: apiKeySchema,
  models: modelNamesSchema,
  defaultModel: z.string().trim().max(200),
});
