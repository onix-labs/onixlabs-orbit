import * as z from 'zod';
import type { ZodType } from 'zod';

/**
 * Checks a tag: a word or two, without the `#`, no spaces or commas so it survives CSV and
 * Markdown exports.
 */
export const todoTagSchema: ZodType<string> = z
  .string()
  .min(1)
  .max(40)
  .regex(/^[^\s#,]+$/);
