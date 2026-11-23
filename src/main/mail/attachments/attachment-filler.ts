import type { AttachmentWriter } from '../providers/attachment-writer';

/**
 * Fills a file a piece at a time through the writer it is given.
 */
export type AttachmentFiller = (write: AttachmentWriter) => Promise<void>;
