import type { StagedAttachmentId } from './staged-attachment-id';

/**
 * Names one staged file, as when the user removes it from a message before sending.
 */
export interface StagedAttachmentRef {
  readonly id: StagedAttachmentId;
}
