import * as z from 'zod';
import type { ZodType } from 'zod';

import type { EventCategory } from './event-category';
import { hexColorSchema } from './hex-color-schema';

/**
 * Checks an {@link EventCategory}.
 */
export const eventCategorySchema: ZodType<EventCategory> = z.strictObject({
  name: z.string().max(255),
  color: hexColorSchema.optional(),
});
