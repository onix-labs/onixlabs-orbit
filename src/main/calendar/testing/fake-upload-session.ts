/**
 * An upload session on {@link FakeGraphServer}: the file it is for, and the pieces received so far.
 */
export interface FakeUploadSession {
  readonly eventId: string;
  readonly name: unknown;
  readonly contentType: unknown;
  readonly size: number;
  readonly chunks: Array<Uint8Array>;
}
