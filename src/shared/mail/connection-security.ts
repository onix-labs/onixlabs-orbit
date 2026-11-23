/**
 * How a mail server connection is protected.
 */
export enum ConnectionSecurity {
  /** Encrypted from the first byte (IMAP 993, SMTP 465). */
  Tls = 'tls',
  /** Plain at first, then encrypted before anything is sent (SMTP 587, IMAP 143); refused if the server won't. */
  StartTls = 'starttls',
  /** Never encrypted: anyone on the network could read the mail and the password. */
  None = 'none',
}
