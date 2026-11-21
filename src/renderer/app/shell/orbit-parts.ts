import { AppPath } from '../app-path';
import type { OrbitPart } from './orbit-part';

/**
 * The parts of Orbit, in the order the side strip shows them.
 */
export const orbitParts: ReadonlyArray<OrbitPart> = [
  { path: AppPath.Browser, label: 'Browser', icon: 'planet' },
  { path: AppPath.Mail, label: 'Mail', icon: 'envelope-simple-open' },
  { path: AppPath.Calendar, label: 'Calendar', icon: 'calendar-dots' },
  { path: AppPath.Todos, label: 'To-dos', icon: 'checkbox' },
  { path: AppPath.Notes, label: 'Notes', icon: 'notebook' },
  { path: AppPath.Assistant, label: 'Assistant', icon: 'sparkles' },
];
