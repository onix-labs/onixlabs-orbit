import type { ApprovalDecision } from './approval-decision';
import type { ApprovalId } from './approval-id';

/**
 * The user's answer to one approval request.
 */
export interface ApprovalAnswer {
  readonly id: ApprovalId;
  readonly decision: ApprovalDecision;
}
