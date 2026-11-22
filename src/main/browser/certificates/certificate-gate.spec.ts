import { describe, expect, it } from 'vitest';

import type { CertificateDecision } from './certificate-decision';
import type { CertificateFacts } from './certificate-facts';
import { CertificateGate } from './certificate-gate';
import { HstsHosts } from './hsts-hosts';

const selfSigned: CertificateFacts = {
  subjectName: 'router.home',
  issuerName: 'router.home',
  validStart: 1_700_000_000,
  validExpiry: 1_900_000_000,
  fingerprint: 'sha256/AAAA',
};
const unknownAuthority: string = 'net::ERR_CERT_AUTHORITY_INVALID';

describe('CertificateGate', (): void => {
  it('shows the certificate and offers to carry on for a self-signed one', (): void => {
    const decision: CertificateDecision = new CertificateGate(new HstsHosts()).decide(
      'https://router.home/',
      unknownAuthority,
      selfSigned,
    );
    expect(decision).toEqual({
      trust: false,
      problem: {
        error: unknownAuthority,
        subject: 'router.home',
        issuer: 'router.home',
        validFrom: 1_700_000_000,
        validUntil: 1_900_000_000,
        fingerprint: 'sha256/AAAA',
        canProceed: true,
      },
    });
  });

  it('trusts the certificate the user carried on with, for that site and that certificate only', (): void => {
    const gate: CertificateGate = new CertificateGate(new HstsHosts());
    const { problem } = gate.decide('https://router.home/', unknownAuthority, selfSigned);
    expect(gate.proceed('https://router.home/', problem)).toBe(true);

    expect(gate.decide('https://router.home/admin', unknownAuthority, selfSigned).trust).toBe(true);
    expect(gate.decide('https://other.home/', unknownAuthority, selfSigned).trust).toBe(false);
    expect(
      gate.decide('https://router.home/', unknownAuthority, { ...selfSigned, fingerprint: 'sha256/BBBB' }).trust,
    ).toBe(false);
    gate.forgetAll();
    expect(gate.decide('https://router.home/', unknownAuthority, selfSigned).trust).toBe(false);
  });

  it('never offers to pass a revoked or otherwise broken certificate', (): void => {
    const gate: CertificateGate = new CertificateGate(new HstsHosts());
    for (const error of [
      'net::ERR_CERT_REVOKED',
      'net::ERR_CERT_WEAK_KEY',
      'net::ERR_SSL_PINNED_KEY_NOT_IN_CERT_CHAIN',
    ]) {
      const decision: CertificateDecision = gate.decide('https://router.home/', error, selfSigned);
      expect(decision.problem.canProceed).toBe(false);
      expect(gate.proceed('https://router.home/', { ...decision.problem, canProceed: true })).toBe(false);
      expect(gate.decide('https://router.home/', error, selfSigned).trust).toBe(false);
    }
  });

  it('never offers to pass for a site that asked for secure connections only', (): void => {
    const hsts: HstsHosts = new HstsHosts((): number => 0);
    hsts.seen('bank.example', 'max-age=31536000; includeSubDomains');
    const gate: CertificateGate = new CertificateGate(hsts);
    for (const url of ['https://bank.example/', 'https://login.bank.example/', 'https://shop.dev/']) {
      const decision: CertificateDecision = gate.decide(url, unknownAuthority, selfSigned);
      expect(decision.problem.canProceed).toBe(false);
      // Even when the error page is made to claim otherwise.
      expect(gate.proceed(url, { ...decision.problem, canProceed: true })).toBe(false);
    }
  });
});
