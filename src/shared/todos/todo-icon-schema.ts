import * as z from 'zod';
import type { ZodType } from 'zod';

/**
 * Checks a list's icon: a Tabler icon name, which becomes part of a CSS class.
 */
export const todoIconSchema: ZodType<string> = z
  .string()
  .min(1)
  .max(40)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
