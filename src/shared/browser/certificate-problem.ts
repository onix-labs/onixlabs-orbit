/**
 * A site's certificate that Orbit couldn't trust, as its error page shows it.
 */
export interface CertificateProblem {
  /** Chromium's name for what is wrong, such as `net::ERR_CERT_AUTHORITY_INVALID`. */
  readonly error: string;
  /** Who the certificate says it is for. */
  readonly subject: string;
  /** Who issued it. */
  readonly issuer: string;
  /** When it starts to be valid, in seconds since 1970. */
  readonly validFrom: number;
  /** When it stops being valid, in seconds since 1970. */
  readonly validUntil: number;
  /** Its SHA-256 fingerprint, as Chromium gives it. */
  readonly fingerprint: string;
  /**
   * Whether the user may carry on to the site anyway, for this session only. Never for a site that
   * asks browsers to always use a secure connection (HSTS), nor for a revoked or otherwise broken
   * certificate.
   */
  readonly canProceed: boolean;
}
