/**
 * The limits on files added to a question (see `chatFileLimits`).
 */
export interface ChatFileLimitSet {
  readonly filesPerQuestion: number;
  /** A picture's bytes, before base64. */
  readonly imageBytes: number;
  /** A text file's length, in characters. */
  readonly textLength: number;
  readonly nameLength: number;
  /** The picture types every service that reads pictures takes. */
  readonly imageMediaTypes: ReadonlyArray<string>;
}
