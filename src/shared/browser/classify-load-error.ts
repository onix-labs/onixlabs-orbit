import { PageErrorKind } from './page-error-kind';

/**
 * Sorts one of Chromium's network error codes into what Orbit tells the user.
 * @param code The error code (negative), as `did-fail-load` reports it.
 * @returns Returns the kind of error.
 */
export function classifyLoadError(code: number): PageErrorKind {
  // Chromium's certificate errors are -200 to -299.
  if (code <= -200 && code > -300) {
    return PageErrorKind.Certificate;
  }
  switch (code) {
    case -106:
      return PageErrorKind.Offline;
    case -105:
    case -137:
      return PageErrorKind.NotFound;
    case -7:
    case -15:
    case -21:
    case -100:
    case -101:
    case -102:
    case -104:
    case -109:
    case -118:
    case -324:
      return PageErrorKind.Unreachable;
    case -10:
    case -20:
    case -27:
    case -301:
      return PageErrorKind.Blocked;
    default:
      return PageErrorKind.Other;
  }
}
