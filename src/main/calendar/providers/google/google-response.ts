import { ResponseStatus } from '@shared/calendar/models/response-status';

/**
 * Reads a Google guest's `responseStatus` (`needsAction`, `declined`, `tentative`, `accepted`).
 * @param value The value.
 * @returns Returns the response.
 */
export function googleResponse(value: string | null | undefined): ResponseStatus {
  switch (value) {
    case 'accepted':
      return ResponseStatus.Accepted;
    case 'tentative':
      return ResponseStatus.Tentative;
    case 'declined':
      return ResponseStatus.Declined;
    default:
      return ResponseStatus.NeedsAction;
  }
}
