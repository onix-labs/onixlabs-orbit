import { InvitationResponse } from './invitation-response';
import { ResponseStatus } from './response-status';

/**
 * The status an answer to an invitation leaves the user with.
 * @param response The answer.
 * @returns Returns the status.
 */
export function responseStatusOfInvitation(response: InvitationResponse): ResponseStatus {
  switch (response) {
    case InvitationResponse.Accept:
      return ResponseStatus.Accepted;
    case InvitationResponse.Tentative:
      return ResponseStatus.Tentative;
    case InvitationResponse.Decline:
      return ResponseStatus.Declined;
  }
}
