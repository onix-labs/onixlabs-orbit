import * as z from 'zod';
import type { ZodType } from 'zod';

import type { BusyBlock } from './busy-block';
import { ShowAs } from './show-as';

/**
 * Checks a {@link BusyBlock}.
 */
export const busyBlockSchema: ZodType<BusyBlock> = z.strictObject({
  start: z.iso.datetime({ offset: true }),
  end: z.iso.datetime({ offset: true }),
  showAs: z.enum(ShowAs),
});
