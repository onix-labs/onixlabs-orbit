/**
 * Limits on a program run.
 */
export interface ExecFileOptions {
  /** How long it may take, in milliseconds. */
  readonly timeout: number;
  /** The most it may print, in bytes. */
  readonly maxBuffer: number;
}
