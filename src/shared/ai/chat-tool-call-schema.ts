import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ChatToolCall } from './chat-tool-call';

/**
 * Checks a {@link ChatToolCall}.
 */
export const chatToolCallSchema: ZodType<ChatToolCall> = z.object({
  id: z.string(),
  name: z.string(),
  input: z.record(z.string(), z.unknown()),
});
