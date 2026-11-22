/**
 * A message names a staged file Orbit doesn't have: it was removed, sent already, kept too long,
 * or never staged at all.
 */
export class StagedAttachmentMissingError extends Error {
  public constructor(options?: ErrorOptions) {
    super('A file added to the message is no longer waiting to be sent.', options);
    this.name = 'StagedAttachmentMissingError';
  }
}
