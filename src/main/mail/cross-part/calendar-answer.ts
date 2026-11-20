/**
 * What mail reads from the answer of `calendar.respond-to-invitation`. `replyIcs` and `replyTo`
 * come only for an invitation kept in Orbit's own calendar, whose organiser hears nothing unless
 * mail sends the reply.
 */
export interface CalendarAnswer {
  readonly replyIcs?: string | undefined;
  readonly replyTo?: string | undefined;
}
