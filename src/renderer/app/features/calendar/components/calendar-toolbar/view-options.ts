import type { SegmentedOption } from '@pebble/components/segmented-control/segmented-option';
import { CalendarViewKind } from '@shared/calendar/models/calendar-view-kind';

/**
 * The views the toolbar offers, with their keyboard shortcuts in the tooltip. The icons stand in for
 * the labels when the toolbar is short of room.
 */
export const viewOptions: ReadonlyArray<SegmentedOption> = [
  { value: CalendarViewKind.Day, label: 'Day', icon: 'calendar-dot', hint: 'Day (D)' },
  { value: CalendarViewKind.WorkWeek, label: 'Work week', icon: 'briefcase', hint: 'Work week (X)' },
  { value: CalendarViewKind.Week, label: 'Week', icon: 'columns', hint: 'Week (W)' },
  { value: CalendarViewKind.Month, label: 'Month', icon: 'calendar-dots', hint: 'Month (M)' },
  { value: CalendarViewKind.Agenda, label: 'Agenda', icon: 'list', hint: 'Agenda (A)' },
  { value: CalendarViewKind.Year, label: 'Year', icon: 'grid-nine', hint: 'Year (Y)' },
];
