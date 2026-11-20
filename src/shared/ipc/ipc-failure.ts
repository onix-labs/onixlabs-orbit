import type { IpcErrorCode } from './ipc-error-code';

/**
 * A request the main process refused or could not answer. Carries a code and a message only: an
 * `Error` does not survive the structured clone, and its stack would leak main-process detail.
 */
export interface IpcFailure {
  readonly ok: false;
  readonly code: IpcErrorCode;
  readonly message: string;
}
