import type { StagedAttachmentIdBrand } from './staged-attachment-id-brand';

/**
 * A random id the main process gives a file the user added to a message. The window names files
 * only by these ids, never by a path, so it can't make Orbit send a file the user didn't add.
 */
export type StagedAttachmentId = string & StagedAttachmentIdBrand;
