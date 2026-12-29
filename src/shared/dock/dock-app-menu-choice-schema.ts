import * as z from 'zod';
import type { ZodType } from 'zod';

import { DockAppMenuCommand } from './dock-app-menu-command';

/**
 * Checks what was chosen in a docked app's menu: a command, or nothing when it was dismissed.
 */
export const dockAppMenuChoiceSchema: ZodType<DockAppMenuCommand | undefined> = z.enum(DockAppMenuCommand).optional();
