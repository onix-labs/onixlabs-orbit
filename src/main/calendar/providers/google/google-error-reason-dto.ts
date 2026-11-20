/**
 * One reason Google gives for an error (`rateLimitExceeded`, `accessNotConfigured`…).
 */
export interface GoogleErrorReasonDto {
  readonly reason?: string | null | undefined;
}
