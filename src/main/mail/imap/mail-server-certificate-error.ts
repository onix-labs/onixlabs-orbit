/**
 * The mail server's certificate isn't for its name, or can't be trusted: someone may be in the way.
 */
export class MailServerCertificateError extends Error {
  public constructor(options?: ErrorOptions) {
    super('The mail server’s certificate can’t be trusted, so Orbit stopped.', options);
    this.name = 'MailServerCertificateError';
  }
}
