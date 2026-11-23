/**
 * How much downloaded mail is kept on this computer, and the most that may be.
 */
export interface MailStorage {
  readonly usedBytes: number;
  readonly limitMegabytes: number;
}
