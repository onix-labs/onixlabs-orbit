/**
 * A file attached to a pretend message. Its content is text, which is enough for an invitation, a
 * small PDF or a CSV.
 */
export interface PretendSeedAttachment {
  readonly name: string;
  readonly contentType: string;
  readonly content: string;
  /** A picture's bytes, in base64; `content` is then empty. */
  readonly base64?: string | undefined;
  /** For a picture shown inside the body, which refers to it as `cid:<contentId>`. */
  readonly contentId?: string | undefined;
}
