import type { AiPreset } from '@shared/ai/ai-preset';
import type { ConversationId } from '@shared/ai/conversation-id';

import type { ModelInfo } from '../providers/model-info';
import type { ModelProvider } from '../providers/model-provider';
import type { AgentDefinition } from './agent-definition';
import type { AgentRunMode } from './agent-run-mode';

/**
 * One run of an agent over a conversation.
 */
export interface AgentRun {
  readonly conversationId: ConversationId;
  readonly agent: AgentDefinition;
  readonly mode: AgentRunMode;
  readonly provider: ModelProvider;
  readonly preset: AiPreset;
  readonly model: string;
  /** The limits the service reported for the model, when it did. */
  readonly limits?: ModelInfo | undefined;
  /** The subject keys a woken agent may make suggestions about. */
  readonly subjectKeys: ReadonlyArray<string>;
  readonly signal: AbortSignal;
}
