/**
 * The item the user attached to a question could not be read: its part is not running, or the
 * email, tab or note has gone. The question is not sent, so the agent never answers about
 * something it did not see.
 */
export class AttachmentReadError extends Error {
  public override readonly name: string = 'AttachmentReadError';

  public constructor(message: string, options?: ErrorOptions) {
    super(message, options);
  }
}
