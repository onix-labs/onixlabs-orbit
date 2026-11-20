import type { IpcInvocation } from './ipc-invocation';

/**
 * Answers a request whose shape and sender have already been checked.
 */
export type InvokeHandler<TRequest, TResponse> = (request: TRequest, invocation: IpcInvocation) => Promise<TResponse>;
