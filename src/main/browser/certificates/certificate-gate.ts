import type { CertificateProblem } from '@shared/browser/certificate-problem';

import { hostOf } from '../host-of';
import type { CertificateDecision } from './certificate-decision';
import type { CertificateFacts } from './certificate-facts';
import type { HstsHosts } from './hsts-hosts';

/**
 * The certificate errors a person may choose to pass: a certificate no known authority vouches for
 * (as a device on a home network has), one for another name, or one out of date. A revoked, weak,
 * pinned-against or otherwise broken certificate never is, as in Chrome.
 */
const passableErrors: ReadonlySet<string> = new Set<string>([
  'net::ERR_CERT_AUTHORITY_INVALID',
  'net::ERR_CERT_COMMON_NAME_INVALID',
  'net::ERR_CERT_DATE_INVALID',
]);

/**
 * Decides about certificates Chromium can't trust. A main page's certificate error shows Orbit's
 * error page with the certificate, and where it is safe to offer, "Continue anyway": then that
 * certificate is trusted for that site until Orbit quits (or the private window closes), and for
 * nothing else. Never for a site that asked for secure connections only (HSTS), under a
 * secure-only domain, or for an error no one should pass; never for a frame inside a page.
 */
export class CertificateGate {
  private readonly allowed: Set<string> = new Set<string>();

  /**
   * @param hsts The sites that asked for secure connections only.
   */
  public constructor(private readonly hsts: HstsHosts) {}

  /**
   * @param url The address whose certificate failed.
   * @param error Chromium's name for what is wrong.
   * @param certificate The certificate.
   * @returns Returns whether to trust it now, and what to show about it.
   */
  public decide(url: string, error: string, certificate: CertificateFacts): CertificateDecision {
    const host: string | undefined = hostOf(url);
    const canProceed: boolean = host !== undefined && passableErrors.has(error) && !this.hsts.isSecureOnly(host);
    const problem: CertificateProblem = {
      error,
      subject: certificate.subjectName,
      issuer: certificate.issuerName,
      validFrom: certificate.validStart,
      validUntil: certificate.validExpiry,
      fingerprint: certificate.fingerprint,
      canProceed,
    };
    return {
      trust: canProceed && host !== undefined && this.allowed.has(keyOf(host, error, certificate.fingerprint)),
      problem,
    };
  }

  /**
   * Trusts a certificate for its site until Orbit quits, as the user chose on the error page. Only a
   * problem that may be passed is, checked again now.
   * @param url The site's address.
   * @param problem The certificate, as the error page showed it.
   * @returns Returns whether it is trusted now.
   */
  public proceed(url: string, problem: CertificateProblem): boolean {
    const host: string | undefined = hostOf(url);
    if (host === undefined || !passableErrors.has(problem.error) || this.hsts.isSecureOnly(host)) {
      return false;
    }
    this.allowed.add(keyOf(host, problem.error, problem.fingerprint));
    return true;
  }

  /** Forgets every certificate the user chose to trust. */
  public forgetAll(): void {
    this.allowed.clear();
  }
}

function keyOf(host: string, error: string, fingerprint: string): string {
  return `${host} ${error} ${fingerprint}`;
}
