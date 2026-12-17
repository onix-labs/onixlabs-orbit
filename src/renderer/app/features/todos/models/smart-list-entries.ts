import { SmartListKind } from '@shared/todos/smart-list-kind';

import type { SmartListEntry } from './smart-list-entry';

/**
 * The smart lists, in the order the sidebar shows them (and ⌘1–⌘8 picks them).
 */
export const smartListEntries: ReadonlyArray<SmartListEntry> = [
  { kind: SmartListKind.Today, label: 'Today', icon: 'sun', emptyText: 'Nothing is due today.' },
  { kind: SmartListKind.Overdue, label: 'Overdue', icon: 'alarm', emptyText: 'Nothing is overdue.' },
  { kind: SmartListKind.Tomorrow, label: 'Tomorrow', icon: 'sun-horizon', emptyText: 'Nothing is due tomorrow.' },
  { kind: SmartListKind.Upcoming, label: 'Upcoming', icon: 'calendar-event', emptyText: 'Nothing is due later.' },
  { kind: SmartListKind.Flagged, label: 'Flagged', icon: 'flag', emptyText: 'Flag a to-do to keep it here.' },
  {
    kind: SmartListKind.Anytime,
    label: 'Anytime',
    icon: 'hourglass',
    emptyText: 'To-dos with no due day, and those not started yet, wait here.',
  },
  { kind: SmartListKind.All, label: 'All', icon: 'inbox', emptyText: 'Every open to-do shows here.' },
  { kind: SmartListKind.Completed, label: 'Completed', icon: 'circle-check', emptyText: 'Nothing is done yet.' },
];
