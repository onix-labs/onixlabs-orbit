import type { ActionEffect } from '../actions/action-effect';
import type { OrbitPartName } from '../actions/orbit-part-name';
import type { ApprovalId } from './approval-id';
import type { ConversationId } from './conversation-id';

/**
 * An agent asks to run an action: which one, the exact input, and why the user is being asked.
 */
export interface ApprovalRequest {
  readonly id: ApprovalId;
  readonly agent: OrbitPartName;
  readonly conversationId: ConversationId | undefined;
  readonly actionName: string;
  readonly actionTitle: string;
  readonly effect: ActionEffect;
  /** The input, pretty-printed JSON. */
  readonly input: string;
  /** Why the user is asked, one sentence each. */
  readonly reasons: ReadonlyArray<string>;
  /** What the agent said just before asking, if anything. */
  readonly agentNote: string;
  readonly followsUntrusted: boolean;
  readonly canApproveForConversation: boolean;
  readonly requestedAt: string;
  readonly expiresAt: string;
}
