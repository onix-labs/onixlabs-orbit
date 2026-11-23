/**
 * How far an attachment being fetched has got.
 */
export interface AttachmentProgress {
  readonly transferId: string;
  readonly received: number;
  /** Its size, as the message gave it; 0 when unknown. */
  readonly total: number;
}
