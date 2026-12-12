/**
 * One of a Graph event's attachments: a file (with its bytes when fetched alone), an Outlook item,
 * or a link to OneDrive.
 */
export interface GraphAttachmentDto {
  readonly '@odata.type'?: string | null | undefined;
  readonly id: string;
  readonly name?: string | null | undefined;
  readonly contentType?: string | null | undefined;
  readonly size?: number | null | undefined;
  readonly isInline?: boolean | null | undefined;
  /** A file's content, base64. */
  readonly contentBytes?: string | null | undefined;
}
