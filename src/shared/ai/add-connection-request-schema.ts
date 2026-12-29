import * as z from 'zod';
import type { ZodType } from 'zod';

import type { AddConnectionRequest } from './add-connection-request';
import { AiPreset } from './ai-preset';
import { apiKeySchema } from './api-key-schema';
import { baseUrlSchema } from './base-url-schema';
import { modelNamesSchema } from './model-names-schema';

/**
 * Checks an {@link AddConnectionRequest}.
 */
export const addConnectionRequestSchema: ZodType<AddConnectionRequest> = z.strictObject({
  preset: z.enum(AiPreset),
  label: z.string().trim().min(1).max(100),
  baseUrl: baseUrlSchema,
  apiKey: apiKeySchema,
  models: modelNamesSchema,
  defaultModel: z.string().trim().max(200),
});
