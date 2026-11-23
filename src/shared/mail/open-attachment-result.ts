import type { AttachmentOpenRisk } from './attachment-open-risk';

/**
 * How opening an attachment went: opened, or held back until the user confirms the risk named.
 */
export interface OpenAttachmentResult {
  readonly isOpened: boolean;
  /** The file in Downloads it was saved as first. */
  readonly fileName: string;
  readonly risk?: AttachmentOpenRisk | undefined;
}
