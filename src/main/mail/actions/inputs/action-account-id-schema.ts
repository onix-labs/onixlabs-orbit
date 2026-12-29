import * as z from 'zod';
import type { ZodType } from 'zod';

/**
 * An account id as an agent gives it. A plain string, so its JSON Schema can be shown to a model.
 */
export const actionAccountIdSchema: ZodType<string> = z
  .string()
  .regex(/^account-[a-z0-9-]{1,64}$/)
  .describe('The account id, as listed.');
