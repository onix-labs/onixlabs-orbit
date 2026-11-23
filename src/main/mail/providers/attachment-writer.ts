/**
 * Takes an attachment's content a piece at a time, as it arrives.
 */
export type AttachmentWriter = (piece: Uint8Array) => Promise<void>;
