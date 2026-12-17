import type { AttachmentId } from '@shared/notes/attachment-id';

/** A link to the note's own PDF, `[name](attachment:<id>.pdf)`, found in the note. */
export interface FoundPdf {
  /** Where its Markdown starts. */
  readonly from: number;
  /** Where its Markdown ends. */
  readonly to: number;
  readonly id: AttachmentId;
  /** The link's text, which names the file. */
  readonly name: string;
}
