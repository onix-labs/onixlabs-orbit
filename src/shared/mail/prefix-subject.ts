/**
 * Puts `Re:` or `Fwd:` in front of a subject, once.
 * @param prefix `Re` or `Fwd`.
 * @param subject The original subject.
 * @returns Returns the new subject.
 */
export function prefixSubject(prefix: string, subject: string): string {
  const existing: RegExp = new RegExp(`^${prefix}:\\s*`, 'i');
  return existing.test(subject) ? subject : `${prefix}: ${subject}`;
}
