import * as z from 'zod';
import type { ZodType } from 'zod';

/**
 * Reads an `INTEGER` column, which SQLite may hand back as a bigint, as a number.
 */
export const countSchema: ZodType<number> = z
  .union([z.number(), z.bigint()])
  .transform((value: number | bigint): number => Number(value));
