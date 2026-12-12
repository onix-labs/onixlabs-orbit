import type { CalendarStep } from './calendar-step';
import type { CalendarStepOutcome } from './calendar-step-outcome';

/** Carries out one step of undoing or redoing, as any save or delete is sent. */
export type CalendarStepRunner = (step: CalendarStep) => Promise<CalendarStepOutcome>;
