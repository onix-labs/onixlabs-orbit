/**
 * Sends one kind of request and answers with its checked response.
 */
export type Invoker<TRequest, TResponse> = (request: TRequest) => Promise<TResponse>;
