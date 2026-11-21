import { OptionalPart } from '@shared/models/optional-part';

import type { SidebarPartOption } from './sidebar-part-option';

/**
 * The parts the side strip can show, in its own order.
 */
export const sidebarPartOptions: ReadonlyArray<SidebarPartOption> = [
  { part: OptionalPart.Mail, label: 'Mail' },
  { part: OptionalPart.Calendar, label: 'Calendar' },
  { part: OptionalPart.Todos, label: 'To-dos' },
  { part: OptionalPart.Notes, label: 'Notes' },
  { part: OptionalPart.Assistant, label: 'Assistant' },
];
