import { ResponseStatus } from '../models/response-status';

/**
 * Reads a PARTSTAT parameter.
 * @param partStat The value (`ACCEPTED`, `TENTATIVE`…), or `undefined` when absent.
 * @returns Returns the response; a missing or unknown PARTSTAT means the person has not answered.
 */
export function responseStatusOfPartStat(partStat: string | undefined): ResponseStatus {
  switch (partStat?.toUpperCase()) {
    case 'ACCEPTED':
      return ResponseStatus.Accepted;
    case 'TENTATIVE':
      return ResponseStatus.Tentative;
    case 'DECLINED':
      return ResponseStatus.Declined;
    default:
      return ResponseStatus.NeedsAction;
  }
}
