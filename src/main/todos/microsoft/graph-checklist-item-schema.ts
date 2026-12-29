import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GraphChecklistItem } from './graph-checklist-item';

/**
 * Checks a step from Graph. Graph adds fields over time, so unknown ones are allowed.
 */
export const graphChecklistItemSchema: ZodType<GraphChecklistItem> = z.looseObject({
  id: z.string().min(1).max(2048),
  displayName: z.string().max(10_000),
  isChecked: z.boolean(),
});
