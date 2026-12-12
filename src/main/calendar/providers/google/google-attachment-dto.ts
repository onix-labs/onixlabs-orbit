/**
 * A Google event's attachment: a link to a file in Google Drive.
 */
export interface GoogleAttachmentDto {
  readonly fileUrl?: string | null | undefined;
  readonly title?: string | null | undefined;
  readonly mimeType?: string | null | undefined;
  readonly fileId?: string | null | undefined;
}
