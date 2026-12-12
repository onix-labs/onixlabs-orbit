import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import { MenuEntryKind } from '@shared/popups/menu-entry-kind';
import type { MenuEntry } from '@shared/popups/menu-entry';

import { calendarItemPrefix } from './calendar-item-prefix';
import { EventMenuItem } from './event-menu-item';

/**
 * The right-click menu of an event: open, duplicate, copy, the calendars it can move to, and
 * delete. Someone else's invitation and a read-only calendar's event can only be opened, duplicated
 * into one of the user's calendars, and copied. A repeating event moves to another calendar from
 * its window, where the user says which occurrences.
 * @param occurrence The occurrence right-clicked.
 * @param writable The calendars the user can add events to.
 * @returns Returns the menu's entries.
 */
export function buildEventMenu(
  occurrence: CalendarOccurrence,
  writable: ReadonlyArray<CalendarSummary>,
): ReadonlyArray<MenuEntry> {
  const canChange: boolean = !occurrence.isReadOnly && !occurrence.isInvitation;
  const canMove: boolean = canChange && !occurrence.isRecurring;
  const entries: Array<MenuEntry> = [
    { kind: MenuEntryKind.Item, id: EventMenuItem.Open, label: 'Open', icon: 'arrow-right' },
    {
      kind: MenuEntryKind.Item,
      id: EventMenuItem.Duplicate,
      label: 'Duplicate',
      icon: 'copy',
      disabled: writable.length === 0,
    },
    { kind: MenuEntryKind.Item, id: EventMenuItem.Copy, label: 'Copy', icon: 'clipboard' },
  ];
  if (writable.length > 1 || (canMove && writable.length > 0)) {
    entries.push(
      { kind: MenuEntryKind.Separator, id: 'copy-end', label: '' },
      { kind: MenuEntryKind.Heading, id: 'calendars', label: 'Calendar' },
      ...writable.map((calendar: CalendarSummary): MenuEntry => ({
        kind: MenuEntryKind.Item,
        id: `${calendarItemPrefix}${calendar.id}`,
        label: calendar.name,
        checked: calendar.id === occurrence.calendarId,
        disabled: !canMove,
      })),
    );
  }
  entries.push(
    { kind: MenuEntryKind.Separator, id: 'calendars-end', label: '' },
    {
      kind: MenuEntryKind.Item,
      id: EventMenuItem.Delete,
      label: 'Delete',
      icon: 'trash',
      destructive: true,
      disabled: !canChange,
    },
  );
  return entries;
}
