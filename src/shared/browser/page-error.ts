import type { PageErrorKind } from './page-error-kind';

/**
 * Why a tab's page failed to load, shown by Orbit in the page's place.
 */
export interface PageError {
  readonly kind: PageErrorKind;
  /** Chromium's network error code, such as -105. */
  readonly code: number;
  /** Chromium's name for the error, such as `ERR_NAME_NOT_RESOLVED`. */
  readonly description: string;
  readonly url: string;
}
