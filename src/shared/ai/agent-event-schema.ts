import * as z from 'zod';
import type { ZodType } from 'zod';

import type { AgentEvent } from './agent-event';
import { AgentEventKind } from './agent-event-kind';
import { chatToolCallSchema } from './chat-tool-call-schema';
import { chatToolResultSchema } from './chat-tool-result-schema';
import { conversationIdSchema } from './conversation-id-schema';
import { RunFinishReason } from './run-finish-reason';

/**
 * Checks an {@link AgentEvent}.
 */
export const agentEventSchema: ZodType<AgentEvent> = z.object({
  conversationId: conversationIdSchema,
  kind: z.enum(AgentEventKind),
  text: z.string(),
  toolCall: z.union([chatToolCallSchema, z.undefined()]),
  toolResult: z.union([chatToolResultSchema, z.undefined()]),
  finish: z.union([z.enum(RunFinishReason), z.undefined()]),
});
