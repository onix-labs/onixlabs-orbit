/**
 * What Orbit reads of a certificate: the part of Electron's `Certificate` it needs.
 */
export interface CertificateFacts {
  readonly subjectName: string;
  readonly issuerName: string;
  /** Seconds since 1970. */
  readonly validStart: number;
  /** Seconds since 1970. */
  readonly validExpiry: number;
  readonly fingerprint: string;
}
