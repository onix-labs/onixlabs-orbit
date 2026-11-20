import { InvitationResponse } from '@shared/calendar/models/invitation-response';

/**
 * Writes an answer to an invitation as Google's `responseStatus`.
 * @param response The answer.
 * @returns Returns `accepted`, `tentative` or `declined`.
 */
export function googleResponseStatusOf(response: InvitationResponse): string {
  switch (response) {
    case InvitationResponse.Accept:
      return 'accepted';
    case InvitationResponse.Tentative:
      return 'tentative';
    case InvitationResponse.Decline:
      return 'declined';
  }
}
