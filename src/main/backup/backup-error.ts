/**
 * A backup or a restore that could not be done, with a message fit to show the user.
 */
export class BackupError extends Error {
  public constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'BackupError';
  }
}
