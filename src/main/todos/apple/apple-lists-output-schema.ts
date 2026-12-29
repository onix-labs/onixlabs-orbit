import type { RemoteTodoList } from '@shared/todos/remote-todo-list';
import { remoteTodoListSchema } from '@shared/todos/remote-todo-list-schema';
import * as z from 'zod';
import type { ZodType } from 'zod';

/**
 * Checks what the lists script printed.
 */
export const appleListsOutputSchema: ZodType<ReadonlyArray<RemoteTodoList>> = z.array(remoteTodoListSchema);
