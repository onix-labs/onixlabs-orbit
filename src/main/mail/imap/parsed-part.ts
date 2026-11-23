/**
 * A file or picture a raw message carries.
 */
export interface ParsedPart {
  readonly name: string;
  readonly contentType: string;
  readonly contentId: string | undefined;
  readonly isInline: boolean;
  readonly content: Uint8Array;
}
