/**
 * Says in one line why a request to a host never got an answer, from what `fetch` threw.
 * @param host The host asked.
 * @param error What `fetch` threw.
 * @returns Returns the message and whether the request timed out.
 */
export function describeNetworkFailure(host: string, error: unknown): readonly [string, boolean] {
  const name: string = error instanceof Error ? error.name : '';
  if (name === 'TimeoutError') {
    return [`${host} took too long to answer. Orbit will try again later.`, true];
  }
  const cause: unknown = error instanceof Error ? error.cause : undefined;
  const code: unknown = typeof cause === 'object' && cause !== null && 'code' in cause ? cause.code : undefined;
  if (code === 'ENOTFOUND' || code === 'EAI_AGAIN') {
    return [`Could not find ${host}. Check the internet connection.`, false];
  }
  if (code === 'ECONNREFUSED') {
    return [`${host} refused the connection.`, false];
  }
  return [`Could not reach ${host}. Check the internet connection.`, false];
}
