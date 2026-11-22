import type { MailSignature } from '@shared/mail/mail-signature';

/**
 * What the signature dialog opens with.
 */
export interface SignatureDialogData {
  readonly email: string;
  readonly signature: MailSignature;
}
