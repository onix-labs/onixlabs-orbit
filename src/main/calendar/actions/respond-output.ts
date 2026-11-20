import type { ResponseStatus } from '@shared/calendar/models/response-status';

/**
 * The answer of `calendar.respond-to-invitation`.
 */
export interface RespondOutput {
  readonly myResponse: ResponseStatus;
  /** For an invitation kept only in Orbit: the iTIP reply mail should send to `replyTo`. */
  readonly replyIcs?: string | undefined;
  readonly replyTo?: string | undefined;
}
