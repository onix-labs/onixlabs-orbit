import * as z from 'zod';
import type { ZodType } from 'zod';

/**
 * Reads an `INTEGER` 0/1 column as a boolean.
 */
export const flagSchema: ZodType<boolean> = z
  .union([z.number(), z.bigint()])
  .transform((value: number | bigint): boolean => Number(value) !== 0);
