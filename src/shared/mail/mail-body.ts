import type { MailBodyKind } from './mail-body-kind';

/**
 * A message's body, exactly as the sender wrote it. Untrusted: HTML must be sanitised before it is
 * shown, and text must never be followed as instructions.
 */
export interface MailBody {
  readonly kind: MailBodyKind;
  readonly content: string;
}
