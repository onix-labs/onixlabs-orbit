import * as z from 'zod';
import type { ZodType } from 'zod';

import type { OllamaProgress } from './ollama-progress';
import { OllamaTask } from './ollama-task';

/**
 * Checks an {@link OllamaProgress}.
 */
export const ollamaProgressSchema: ZodType<OllamaProgress> = z.object({
  task: z.enum(OllamaTask),
  model: z.union([z.string(), z.undefined()]),
  status: z.string(),
  completed: z.number(),
  total: z.number(),
  done: z.boolean(),
  error: z.union([z.string(), z.undefined()]),
});
