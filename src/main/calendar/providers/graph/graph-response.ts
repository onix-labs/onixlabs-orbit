import { ResponseStatus } from '@shared/calendar/models/response-status';

/**
 * Reads Graph's response values (`accepted`, `tentativelyAccepted`, `notResponded`…).
 * @param response The value.
 * @returns Returns the response.
 */
export function graphResponse(response: string | null | undefined): ResponseStatus {
  switch (response) {
    case 'accepted':
      return ResponseStatus.Accepted;
    case 'tentativelyAccepted':
      return ResponseStatus.Tentative;
    case 'declined':
      return ResponseStatus.Declined;
    case 'organizer':
      return ResponseStatus.None;
    default:
      return ResponseStatus.NeedsAction;
  }
}
