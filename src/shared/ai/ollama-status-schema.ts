import * as z from 'zod';
import type { ZodType } from 'zod';

import { OllamaInstallation } from './ollama-installation';
import type { OllamaStatus } from './ollama-status';

/**
 * Checks an {@link OllamaStatus}.
 */
export const ollamaStatusSchema: ZodType<OllamaStatus> = z.object({
  running: z.boolean(),
  version: z.union([z.string(), z.undefined()]),
  baseUrl: z.string(),
  installation: z.enum(OllamaInstallation),
  canInstall: z.boolean(),
  models: z.array(z.object({ name: z.string(), sizeBytes: z.number(), modifiedAt: z.string() })),
});
