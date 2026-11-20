import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { ConversationId } from '@shared/ai/conversation-id';

/**
 * What an agent proposes. `subjectKey` is the event's: the thing the suggestion is about.
 */
export interface SuggestionDraft {
  readonly agent: OrbitPartName;
  readonly subjectKey: string;
  readonly title: string;
  readonly body: string;
  readonly actionName: string | undefined;
  readonly actionInput: Readonly<Record<string, unknown>> | undefined;
  readonly conversationId: ConversationId | undefined;
}
