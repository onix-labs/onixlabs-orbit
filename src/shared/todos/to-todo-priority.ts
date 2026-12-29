import * as z from 'zod';
import type { ZodSafeParseResult } from 'zod';

import { TodoPriority } from './todo-priority';

/**
 * Reads a priority written in a file.
 * @param value The text, such as `high`.
 * @returns Returns the priority, or `undefined` when the text is not one.
 */
export function toTodoPriority(value: string): TodoPriority | undefined {
  const parsed: ZodSafeParseResult<TodoPriority> = z.enum(TodoPriority).safeParse(value.trim().toLowerCase());
  return parsed.success ? parsed.data : undefined;
}
