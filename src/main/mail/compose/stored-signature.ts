/**
 * A signature as `mail_settings` keeps it, without its account (which is in the key).
 */
export interface StoredSignature {
  readonly text: string;
  readonly isOnReplies: boolean;
}
