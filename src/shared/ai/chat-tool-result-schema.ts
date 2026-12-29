import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ChatToolResult } from './chat-tool-result';
import { ToolCallStatus } from './tool-call-status';

/**
 * Checks a {@link ChatToolResult}.
 */
export const chatToolResultSchema: ZodType<ChatToolResult> = z.object({
  callId: z.string(),
  name: z.string(),
  status: z.enum(ToolCallStatus),
  content: z.string(),
  output: z.string(),
  untrusted: z.boolean(),
});
