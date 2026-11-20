import type { CalendarColor } from '@shared/calendar/models/calendar-color';

/**
 * A colour swatch to choose.
 */
export interface ColorOption {
  readonly color: CalendarColor;
  readonly label: string;
  readonly className: string;
}
