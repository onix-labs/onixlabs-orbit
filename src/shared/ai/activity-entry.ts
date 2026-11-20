import type { OrbitPartName } from '../actions/orbit-part-name';
import type { ActivityDecision } from './activity-decision';
import type { ActivityOutcome } from './activity-outcome';
import type { ConversationId } from './conversation-id';

/**
 * One line of the activity log: an action an agent ran or asked to run.
 */
export interface ActivityEntry {
  readonly id: number;
  readonly at: string;
  readonly agent: OrbitPartName;
  readonly conversationId: ConversationId | undefined;
  readonly actionName: string;
  /** The input, shortened, with anything that looks like a secret hidden. */
  readonly inputSummary: string;
  readonly decision: ActivityDecision;
  readonly outcome: ActivityOutcome;
  readonly detail: string;
}
