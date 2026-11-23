import type { AttachmentProgress } from './attachment-progress';

/**
 * Receives each {@link AttachmentProgress}.
 */
export type AttachmentProgressListener = (progress: AttachmentProgress) => void;
