/**
 * Answers a request whose shape has already been checked.
 */
export type InvokeHandler<TRequest, TResponse> = (request: TRequest) => Promise<TResponse>;
