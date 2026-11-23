/**
 * An attachment being fetched: the id it was asked for by, and how far it has got.
 */
export interface AttachmentTransfer {
  readonly transferId: string;
  readonly percent: number;
}
