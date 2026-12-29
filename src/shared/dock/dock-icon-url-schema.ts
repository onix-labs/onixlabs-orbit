import * as z from 'zod';

/** Large enough for a 256-pixel PNG; anything bigger is not an icon. */
const maximumLength: number = 400_000;

/**
 * Checks a docked app's icon: a base64 `data:` image, or an `https:` address.
 */
export const dockIconUrlSchema: z.ZodString = z
  .string()
  .max(maximumLength)
  .regex(/^(data:image\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/]+={0,2}|https:\/\/\S+)$/);
