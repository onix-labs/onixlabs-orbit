import * as z from 'zod';
import type { ZodType } from 'zod';

import type { RemoteTodoList } from './remote-todo-list';

/**
 * Checks a {@link RemoteTodoList}.
 */
export const remoteTodoListSchema: ZodType<RemoteTodoList> = z.strictObject({
  id: z.string().min(1).max(2048),
  name: z.string().max(1000),
});
