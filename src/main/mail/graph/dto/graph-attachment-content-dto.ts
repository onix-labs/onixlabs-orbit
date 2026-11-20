/**
 * Graph's `fileAttachment`, with its content. Item and reference attachments have no `contentBytes`.
 */
export interface GraphAttachmentContentDto {
  readonly '@odata.type'?: string | undefined;
  readonly name?: string | null | undefined;
  readonly contentType?: string | null | undefined;
  readonly contentBytes?: string | null | undefined;
}
