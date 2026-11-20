import type { OrbitPartName } from '../actions/orbit-part-name';
import type { ConversationId } from './conversation-id';
import type { SuggestionId } from './suggestion-id';
import type { SuggestionStatus } from './suggestion-status';

/**
 * Something an agent noticed and proposes, such as "Add this to your calendar?". There is at most
 * one per `subjectKey`, so the same invitation seen in mail and in the calendar asks once, and a
 * dismissed suggestion does not come back.
 */
export interface Suggestion {
  readonly id: SuggestionId;
  readonly agent: OrbitPartName;
  readonly subjectKey: string;
  readonly title: string;
  readonly body: string;
  readonly actionName: string | undefined;
  /** The proposed action's input, pretty-printed JSON. */
  readonly actionInput: string | undefined;
  readonly status: SuggestionStatus;
  readonly outcome: string;
  readonly conversationId: ConversationId | undefined;
  readonly createdAt: string;
  readonly updatedAt: string;
}
