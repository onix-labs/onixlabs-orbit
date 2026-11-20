/**
 * A reference to a Gmail message.
 */
export interface GmailMessageRefDto {
  readonly id: string;
  readonly threadId?: string | undefined;
}
