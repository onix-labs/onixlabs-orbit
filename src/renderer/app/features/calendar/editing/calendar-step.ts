import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import type { EditScope } from '@shared/calendar/models/edit-scope';
import type { EventDraft } from '@shared/calendar/models/event-draft';

import type { CalendarStepKind } from './calendar-step-kind';

/**
 * One way of undoing or redoing a change: a save or delete sent like any other, so it reaches the
 * account as the change itself did.
 */
export interface CalendarStep {
  readonly kind: CalendarStepKind;
  /**
   * The event saved or deleted; absent when the step makes one. For a restore, the event the change
   * made, which goes unless it is part of the series put back.
   */
  readonly eventId?: CalendarEventId | undefined;
  readonly scope: EditScope;
  /** For one occurrence of a series an account expands: which one. */
  readonly occurrenceStart?: string | undefined;
  /** What to save; absent when the step deletes. */
  readonly draft?: EventDraft | undefined;
  /** For a whole Outlook or Google series: whether the draft's repeat is sent (as the change was). */
  readonly repeatChanged?: boolean | undefined;
  /** For a restore: the series as it was kept before the change. */
  readonly keptId?: string | undefined;
  /** For a refusal: why the change can't be taken back, in words for the user. */
  readonly reason?: string | undefined;
}
