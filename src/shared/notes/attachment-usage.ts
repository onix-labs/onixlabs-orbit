/**
 * How much room the notes' attachments take: how many files, and their bytes together.
 */
export interface AttachmentUsage {
  readonly files: number;
  readonly bytes: number;
}
