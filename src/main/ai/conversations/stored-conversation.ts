import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { ConversationId } from '@shared/ai/conversation-id';
import type { ConversationOrigin } from '@shared/ai/conversation-origin';

/**
 * A conversation's row. `hasUntrusted` stays true once content from outside Orbit entered it,
 * because that content stays in what the model reads for the rest of the conversation.
 */
export interface StoredConversation {
  readonly id: ConversationId;
  readonly agent: OrbitPartName;
  readonly title: string;
  readonly origin: ConversationOrigin;
  readonly hasUntrusted: boolean;
  /** Whether the start of it has been shortened to fit the model, at least once. */
  readonly isShortened: boolean;
  readonly updatedAt: string;
  /** The model the user chose for it; absent uses the agent's. */
  readonly model?: string | undefined;
  /**
   * Whether it was started in a private window: kept in memory only, never written to the
   * database, and left out of the conversation list.
   */
  readonly isPrivate?: boolean | undefined;
}
