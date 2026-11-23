/**
 * What fetching older mail found.
 */
export interface LoadOlderResult {
  /** Whether the oldest mail has been reached, so there is nothing more to fetch. */
  readonly isAtEnd: boolean;
}
