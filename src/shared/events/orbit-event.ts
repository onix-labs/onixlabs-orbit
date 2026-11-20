import type { OrbitPartName } from '../actions/orbit-part-name';

/**
 * Something that happened in one part, such as a new email arriving. Agents wake only on events
 * from their own part (or when the user asks them something).
 */
export interface OrbitEvent {
  /** The part it happened in. */
  readonly part: OrbitPartName;
  /** What happened, as `<part>.<past-tense-verb>`, such as `mail.message-received`. */
  readonly kind: string;
  /**
   * What it is about, stable across parts, so the same thing seen in two places gives one
   * suggestion: an invitation's iCalendar UID, a message id, a page URL.
   */
  readonly subjectKey: string;
  /** One line a person could read. */
  readonly summary: string;
  /** The details, as plain data. Text from emails or web pages is untrusted. */
  readonly details: Readonly<Record<string, unknown>>;
  readonly occurredAt: string;
}
