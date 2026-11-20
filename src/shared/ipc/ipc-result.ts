import type { IpcFailure } from './ipc-failure';
import type { IpcSuccess } from './ipc-success';

/**
 * What the main process sends back for every request.
 */
export type IpcResult<TValue> = IpcSuccess<TValue> | IpcFailure;
