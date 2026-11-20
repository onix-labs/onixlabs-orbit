import type { IpcErrorCode } from '@shared/ipc/ipc-error-code';

/**
 * The main process refused or failed a request, or answered with something its contract does not
 * allow.
 */
export class IpcRequestError extends Error {
  public constructor(
    message: string,
    public readonly code: IpcErrorCode,
  ) {
    super(message);
    this.name = 'IpcRequestError';
  }
}
