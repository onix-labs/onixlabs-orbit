import type { CertificateProblem } from '@shared/browser/certificate-problem';

/**
 * Why a page's own document failed to load.
 */
export interface LoadFailure {
  readonly code: number;
  readonly description: string;
  readonly url: string;
  /** For a certificate error: the certificate, and whether the user may carry on. */
  readonly certificate?: CertificateProblem | undefined;
}
