import * as z from 'zod';
import type { ZodType } from 'zod';

import type { TitledItem } from './titled-item';

/**
 * Checks that a created to-do or note came back with its title.
 */
export const titledItemSchema: ZodType<TitledItem> = z.object({ title: z.string() });
