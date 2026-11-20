/**
 * iCloud refused an account's email and app-specific password.
 */
export class ICloudRefusedError extends Error {
  public constructor(options?: ErrorOptions) {
    super('iCloud refused the email and app-specific password.', options);
    this.name = 'ICloudRefusedError';
  }
}
