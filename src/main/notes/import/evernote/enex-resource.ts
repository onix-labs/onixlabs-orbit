/**
 * A file attached to an Evernote note: a picture, a PDF, anything. The note's text refers to it by
 * the MD5 hash of its bytes.
 */
export interface EnexResource {
  readonly hash: string;
  readonly mediaType: string;
  readonly fileName: string;
  readonly bytes: Uint8Array;
}
