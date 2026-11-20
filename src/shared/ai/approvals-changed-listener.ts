import type { ApprovalRequest } from './approval-request';

/**
 * Receives the approval requests waiting for the user, whenever they change.
 */
export type ApprovalsChangedListener = (approvals: ReadonlyArray<ApprovalRequest>) => void;
