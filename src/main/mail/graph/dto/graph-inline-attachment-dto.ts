/**
 * An inline attachment, as Graph lists a message's attachments: a file attachment with its bytes.
 */
export interface GraphInlineAttachmentDto {
  readonly id: string;
  readonly contentId?: string | null | undefined;
  readonly size?: number | null | undefined;
  readonly contentBytes?: string | null | undefined;
}
