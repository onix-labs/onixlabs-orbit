import { ResponseStatus } from '../models/response-status';

/**
 * Writes a response as a PARTSTAT parameter.
 * @param response The response.
 * @returns Returns the PARTSTAT value.
 */
export function partStatOfResponseStatus(response: ResponseStatus): string {
  switch (response) {
    case ResponseStatus.Accepted:
      return 'ACCEPTED';
    case ResponseStatus.Tentative:
      return 'TENTATIVE';
    case ResponseStatus.Declined:
      return 'DECLINED';
    case ResponseStatus.None:
    case ResponseStatus.NeedsAction:
      return 'NEEDS-ACTION';
  }
}
