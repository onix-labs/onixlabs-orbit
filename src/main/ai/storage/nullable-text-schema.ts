import { z, type ZodType } from 'zod';

/**
 * Reads a nullable text column as `string | undefined`, so SQLite's `null` stops at the storage
 * boundary.
 */
export const nullableTextSchema: ZodType<string | undefined> = z
  .union([z.string(), z.null()])
  .transform((value: string | null): string | undefined => value ?? undefined);
