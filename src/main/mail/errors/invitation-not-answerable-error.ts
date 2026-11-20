/**
 * The invitation cannot be answered: it was a cancellation, or the organiser's address is missing
 * or not an email address.
 */
export class InvitationNotAnswerableError extends Error {
  public constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'InvitationNotAnswerableError';
  }
}
