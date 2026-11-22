/**
 * A file's bytes didn't match the size it had when the user added it: it changed while Orbit was
 * reading it, so what would be sent isn't what the user chose.
 */
export class FileChangedError extends Error {
  public constructor(fileName: string, options?: ErrorOptions) {
    super(`${fileName} changed while Orbit was reading it.`, options);
    this.name = 'FileChangedError';
  }
}
