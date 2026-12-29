import * as z from 'zod';

/**
 * Checks that a value is an `http` or `https` address: the only kind Orbit bookmarks or opens.
 */
export const webAddressSchema: z.ZodType<string> = z
  .string()
  .max(8192)
  .refine((value: string): boolean => /^https?:\/\//i.test(value) && URL.canParse(value), {
    message: 'Not a web address.',
  });
