// Ported from Studio's src/shared/api/redaction.ts. Platform-neutral, so every process can use it.

const redacted: string = '[redacted]';

const urlCredentials: RegExp = /([a-z][a-z0-9+.-]*:\/\/)[^@/\s]+@/gi;

// A short list of unmistakable shapes rather than a long one of guesses: a false match only hides a
// word that was not secret, while a miss writes a secret down.
const secretShapes: ReadonlyArray<RegExp> = [
  /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g,
  /\bsk-[A-Za-z0-9_-]{16,}\b/g,
  /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/g,
  /\bAKIA[0-9A-Z]{16}\b/g,
  /\bAIza[0-9A-Za-z_-]{35,}\b/g,
  // OAuth access and ID tokens are often JWTs, which have a recognisable shape.
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
];

const labelledSecret: RegExp =
  /\b((?:bearer|basic)\s+|[\w-]*(?:api[_-]?key|access[_-]?token|refresh[_-]?token|auth[_-]?token|token|secret|password|passwd|client[_-]?secret|authorization)["']?\s*[=:]\s*["']?)([^\s"',;&]{8,})/gi;

/**
 * Masks the secrets a text carries: credentials in URLs, tokens recognisable by their shape, and any
 * value labelled as a secret.
 * @param text The text.
 * @returns Returns the text with each secret replaced by `[redacted]`.
 */
export function redactSecrets(text: string): string {
  let result: string = text.replace(urlCredentials, `$1${redacted}@`);
  for (const shape of secretShapes) {
    result = result.replace(shape, redacted);
  }
  return result.replace(labelledSecret, `$1${redacted}`);
}
