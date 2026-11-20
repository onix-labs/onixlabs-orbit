/**
 * Checking an iCloud account went wrong in a way the user can do nothing about but try again: an
 * unexpected answer, a redirect somewhere the password may not go, or an answer Orbit can't read.
 */
export class ICloudDiscoveryError extends Error {
  public constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'ICloudDiscoveryError';
  }
}
