/**
 * A downloaded update is not signed as this Orbit is, so downloading it again would not help.
 */
export class UpdateRefusedError extends Error {
  public constructor(options?: ErrorOptions) {
    super('The update is not signed as this Orbit is.', options);
    this.name = 'UpdateRefusedError';
  }
}
