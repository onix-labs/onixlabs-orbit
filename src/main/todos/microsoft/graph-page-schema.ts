import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GraphPage } from './graph-page';

/**
 * Checks a page from Graph; its items are checked one by one, so one odd item doesn't lose the
 * page.
 */
export const graphPageSchema: ZodType<GraphPage> = z.looseObject({
  value: z.array(z.unknown()),
  '@odata.nextLink': z.url().optional(),
  '@odata.deltaLink': z.url().optional(),
});
