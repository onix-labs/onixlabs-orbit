import * as z from 'zod';
import type { ZodType } from 'zod';

import type { TodosChanged } from './todos-changed';

/**
 * Checks a {@link TodosChanged}.
 */
export const todosChangedSchema: ZodType<TodosChanged> = z.strictObject({
  changedAt: z.iso.datetime({ offset: true }),
});
