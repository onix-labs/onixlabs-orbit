import { SmartListKind } from '@shared/todos/smart-list-kind';

/**
 * The smart lists a to-do can be dropped on: Today makes it due today, Tomorrow due tomorrow, Flagged
 * flags it.
 */
export const dropSmartLists: ReadonlySet<SmartListKind> = new Set<SmartListKind>([
  SmartListKind.Today,
  SmartListKind.Tomorrow,
  SmartListKind.Flagged,
]);
