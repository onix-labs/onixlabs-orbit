import type { InvitationResponse } from '../calendar/models/invitation-response';
import type { MessageRef } from './message-ref';

/**
 * The user's answer to the invitation attached to a message.
 */
export interface AnswerInvitationRequest extends MessageRef {
  readonly response: InvitationResponse;
}
