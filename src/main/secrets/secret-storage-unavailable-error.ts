/**
 * The operating system offers no way to encrypt secrets, so Orbit refuses to store them rather than
 * write them down in the clear.
 */
export class SecretStorageUnavailableError extends Error {
  public constructor() {
    super('Secure storage is not available on this computer.');
    this.name = 'SecretStorageUnavailableError';
  }
}
