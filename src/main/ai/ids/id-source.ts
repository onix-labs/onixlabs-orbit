import { randomBytes, randomUUID } from 'node:crypto';

import type { AiConnectionId } from '@shared/ai/ai-connection-id';
import type { ApprovalId } from '@shared/ai/approval-id';
import type { ConversationId } from '@shared/ai/conversation-id';
import { isAiConnectionId } from '@shared/ai/is-ai-connection-id';
import { isApprovalId } from '@shared/ai/is-approval-id';
import { isConversationId } from '@shared/ai/is-conversation-id';
import { isSuggestionId } from '@shared/ai/is-suggestion-id';
import type { SuggestionId } from '@shared/ai/suggestion-id';

/**
 * Makes the AI engine's ids, and the unguessable markers that fence untrusted content.
 */
export class IdSource {
  public connection(): AiConnectionId {
    const id: string = `conn-${randomUUID()}`;
    if (!isAiConnectionId(id)) {
      throw new Error('A new connection id has the wrong shape.');
    }
    return id;
  }

  public conversation(): ConversationId {
    const id: string = `conv-${randomUUID()}`;
    if (!isConversationId(id)) {
      throw new Error('A new conversation id has the wrong shape.');
    }
    return id;
  }

  public suggestion(): SuggestionId {
    const id: string = `sugg-${randomUUID()}`;
    if (!isSuggestionId(id)) {
      throw new Error('A new suggestion id has the wrong shape.');
    }
    return id;
  }

  public approval(): ApprovalId {
    const id: string = `appr-${randomUUID()}`;
    if (!isApprovalId(id)) {
      throw new Error('A new approval id has the wrong shape.');
    }
    return id;
  }

  /**
   * A marker no email or web page can know in advance, so it cannot fake the end of its fence.
   * @returns Returns 16 random hex characters.
   */
  public nonce(): string {
    return randomBytes(8).toString('hex');
  }
}
