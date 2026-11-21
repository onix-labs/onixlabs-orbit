/**
 * Whether two base URLs reach the same server: the same scheme, host and port. A saved key belongs
 * to the server it was typed for, so moving a connection to another server needs the key again.
 * @param first One base URL.
 * @param second The other.
 * @returns Returns `true` when both parse and share an origin.
 */
export function isSameAiServer(first: string, second: string): boolean {
  try {
    return new URL(first).origin === new URL(second).origin;
  } catch {
    return false;
  }
}
