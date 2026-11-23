import type { CertificateProblem } from '@shared/browser/certificate-problem';

/**
 * What to do about a certificate Chromium can't trust.
 */
export interface CertificateDecision {
  /** Whether to trust it now, because the user chose to carry on to this site with it. */
  readonly trust: boolean;
  /** What the error page shows about it. */
  readonly problem: CertificateProblem;
}
