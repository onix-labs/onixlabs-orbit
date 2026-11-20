/**
 * The user's answer to an approval request.
 */
export enum ApprovalDecision {
  ApproveOnce = 'approve-once',
  /** Approves this action for the rest of the conversation. Never offered for send, delete, book, pay or share. */
  ApproveForConversation = 'approve-for-conversation',
  Deny = 'deny',
}
