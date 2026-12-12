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
  /** The event saved or deleted; absent when the step makes one. */
  readonly eventId?: CalendarEventId | undefined;
  readonly scope: EditScope;
  /** For one occurrence of a series an account expands: which one. */
  readonly occurrenceStart?: string | undefined;
  /** What to save; absent when the step deletes. */
  readonly draft?: EventDraft | undefined;
}
