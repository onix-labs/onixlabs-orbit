import * as z from 'zod';
import type { ZodType } from 'zod';

import { isTodoSectionId } from './is-todo-section-id';
import type { TodoSectionId } from './todo-section-id';

/**
 * Checks a {@link TodoSectionId}.
 */
export const todoSectionIdSchema: ZodType<TodoSectionId> = z.custom<TodoSectionId>(isTodoSectionId, {
  message: 'Not a to-do section id.',
});
