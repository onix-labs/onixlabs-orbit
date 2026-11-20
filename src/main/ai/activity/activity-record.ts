import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { ActivityDecision } from '@shared/ai/activity-decision';
import type { ActivityOutcome } from '@shared/ai/activity-outcome';
import type { ConversationId } from '@shared/ai/conversation-id';

/**
 * A line to add to the activity log. The input is summarised and redacted by the log itself.
 */
export interface ActivityRecord {
  readonly agent: OrbitPartName;
  readonly conversationId: ConversationId | undefined;
  readonly actionName: string;
  readonly input: unknown;
  readonly decision: ActivityDecision;
  readonly outcome: ActivityOutcome;
  readonly detail: string;
}
