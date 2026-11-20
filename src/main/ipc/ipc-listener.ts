import type { IpcInvocation } from './ipc-invocation';

/**
 * Receives a raw request. The payload is untrusted until the registry has checked it.
 */
export type IpcListener = (invocation: IpcInvocation, payload: unknown) => Promise<unknown>;
