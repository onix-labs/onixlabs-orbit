import * as z from 'zod';
import type { ZodType } from 'zod';

import type { OllamaModelRequest } from './ollama-model-request';

/**
 * Checks an {@link OllamaModelRequest}. Model names are short and plain, so anything else is refused
 * before it reaches Ollama.
 */
export const ollamaModelRequestSchema: ZodType<OllamaModelRequest> = z.strictObject({
  model: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9._\-/:]{1,200}$/),
});
