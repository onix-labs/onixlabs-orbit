import type { StagedAttachment } from '@shared/mail/staged-attachment';

/**
 * Where the editor hands a picture pasted or dropped into a message, to be sent inside it.
 */
export interface InlineImageStager {
  stageAttachment(file: File): Promise<StagedAttachment>;
}
