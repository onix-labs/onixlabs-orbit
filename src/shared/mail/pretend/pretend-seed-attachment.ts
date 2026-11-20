/**
 * A file attached to a pretend message. Its content is text, which is enough for an invitation, a
 * small PDF or a CSV.
 */
export interface PretendSeedAttachment {
  readonly name: string;
  readonly contentType: string;
  readonly content: string;
}
