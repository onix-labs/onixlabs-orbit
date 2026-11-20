/**
 * The body of a Gmail message part: inline data, or an attachment id to fetch it by.
 */
export interface GmailPartBodyDto {
  readonly attachmentId?: string | undefined;
  readonly size?: number | undefined;
  readonly data?: string | undefined;
}
