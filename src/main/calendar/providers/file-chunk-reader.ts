/**
 * Reads up to `length` bytes of a file from `offset`.
 */
export type FileChunkReader = (offset: number, length: number) => Promise<Uint8Array>;
