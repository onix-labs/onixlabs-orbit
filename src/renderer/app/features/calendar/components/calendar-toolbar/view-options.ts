import type { SegmentedOption } from '@pebble/components/segmented-control/segmented-option';
import { CalendarViewKind } from '@shared/calendar/models/calendar-view-kind';

/**
 * The views the toolbar offers, with their keyboard shortcuts in the label's tooltip.
 */
export const viewOptions: ReadonlyArray<SegmentedOption> = [
  { value: CalendarViewKind.Day, label: 'Day' },
  { value: CalendarViewKind.WorkWeek, label: 'Work week' },
  { value: CalendarViewKind.Week, label: 'Week' },
  { value: CalendarViewKind.Month, label: 'Month' },
  { value: CalendarViewKind.Agenda, label: 'Agenda' },
  { value: CalendarViewKind.Year, label: 'Year' },
];
