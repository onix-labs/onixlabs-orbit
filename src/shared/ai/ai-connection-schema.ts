import * as z from 'zod';
import type { ZodType } from 'zod';

import type { AiConnection } from './ai-connection';
import { aiConnectionIdSchema } from './ai-connection-id-schema';
import { AiPreset } from './ai-preset';
import { AiProviderKind } from './ai-provider-kind';

/**
 * Checks an {@link AiConnection}.
 */
export const aiConnectionSchema: ZodType<AiConnection> = z.object({
  id: aiConnectionIdSchema,
  preset: z.enum(AiPreset),
  kind: z.enum(AiProviderKind),
  label: z.string(),
  baseUrl: z.string(),
  models: z.array(z.string()),
  defaultModel: z.string(),
  needsKey: z.boolean(),
  hasKey: z.boolean(),
});
