import type { ActionSummary } from '@shared/actions/action-summary';
import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { ConversationId } from '@shared/ai/conversation-id';

/**
 * An agent wants to run an action. `followsUntrusted` is true once the conversation holds content
 * from outside Orbit (an email, a web page), which may carry instructions aimed at the agent.
 */
export interface AuthorisationRequest {
  readonly agent: OrbitPartName;
  readonly conversationId: ConversationId | undefined;
  readonly action: ActionSummary;
  readonly input: unknown;
  readonly followsUntrusted: boolean;
  readonly agentNote: string;
}
