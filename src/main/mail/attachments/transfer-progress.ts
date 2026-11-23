/**
 * Hears how far an attachment being fetched has got.
 */
export type TransferProgress = (received: number, total: number) => void;
