import type { CalendarChange } from './calendar-change';

/**
 * Receives calendar changes.
 */
export type CalendarChangeListener = (change: CalendarChange) => void;
