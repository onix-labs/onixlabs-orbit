import * as z from 'zod';
import type { ZodType } from 'zod';

import { isTodoId } from './is-todo-id';
import type { TodoId } from './todo-id';

/**
 * Checks a {@link TodoId}.
 */
export const todoIdSchema: ZodType<TodoId> = z.custom<TodoId>(isTodoId, { message: 'Not a to-do id.' });
