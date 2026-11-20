import type { GoogleErrorBodyDto } from './google-error-body-dto';

/**
 * Google's error answer: `{ "error": { "message", "errors": [{ "reason": "rateLimitExceeded" }] } }`.
 */
export interface GoogleErrorDto {
  readonly error?: GoogleErrorBodyDto | null | undefined;
}
