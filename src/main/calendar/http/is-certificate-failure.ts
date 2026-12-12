/** The codes Node gives a TLS certificate it refused. */
const certificateCodes: ReadonlySet<string> = new Set<string>([
  'ERR_TLS_CERT_ALTNAME_INVALID',
  'DEPTH_ZERO_SELF_SIGNED_CERT',
  'SELF_SIGNED_CERT_IN_CHAIN',
  'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
  'UNABLE_TO_GET_ISSUER_CERT',
  'UNABLE_TO_GET_ISSUER_CERT_LOCALLY',
  'CERT_HAS_EXPIRED',
  'CERT_NOT_YET_VALID',
  'CERT_REVOKED',
  'CERT_UNTRUSTED',
  'CERT_SIGNATURE_FAILURE',
  'HOSTNAME_MISMATCH',
]);

/**
 * Whether `fetch` failed because the server's certificate isn't for its host or can't be trusted.
 * @param error What `fetch` threw.
 * @returns Returns `true` for a certificate failure.
 */
export function isCertificateFailure(error: unknown): boolean {
  let current: unknown = error;
  // fetch wraps the socket's error as its cause, sometimes twice.
  for (let depth: number = 0; depth < 4 && current instanceof Error; depth++) {
    const code: unknown = 'code' in current ? current.code : undefined;
    if (typeof code === 'string' && certificateCodes.has(code)) {
      return true;
    }
    current = current.cause;
  }
  return false;
}
