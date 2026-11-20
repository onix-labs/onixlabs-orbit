/**
 * Graph's `attachment`, as listed with a message.
 */
export interface GraphAttachmentDto {
  readonly id: string;
  readonly name?: string | null | undefined;
  readonly contentType?: string | null | undefined;
  readonly size?: number | null | undefined;
  readonly isInline?: boolean | null | undefined;
}
