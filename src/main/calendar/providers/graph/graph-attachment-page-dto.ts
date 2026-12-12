import type { GraphAttachmentDto } from './graph-attachment-dto';

/**
 * A page of a Graph event's attachments.
 */
export interface GraphAttachmentPageDto {
  readonly value?: ReadonlyArray<GraphAttachmentDto> | null | undefined;
}
