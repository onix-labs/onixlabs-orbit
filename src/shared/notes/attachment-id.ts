import type { AttachmentIdBrand } from './attachment-id-brand';

/**
 * Identifies an attachment. It is the SHA-256 of the file's bytes and its extension, so the same image pasted twice is stored once, and an id can never name a path outside the attachments folder.
 */
export type AttachmentId = string & AttachmentIdBrand;
