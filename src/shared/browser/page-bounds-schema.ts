import * as z from 'zod';
import type { ZodType } from 'zod';

import type { PageBounds } from './page-bounds';

const coordinate: z.ZodNumber = z.number().min(0).max(100_000);

/**
 * Checks {@link PageBounds}.
 */
export const pageBoundsSchema: ZodType<PageBounds> = z.strictObject({
  x: coordinate,
  y: coordinate,
  width: coordinate,
  height: coordinate,
  isVisible: z.boolean(),
});
