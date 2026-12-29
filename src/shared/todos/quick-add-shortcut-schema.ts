import * as z from 'zod';
import type { ZodType } from 'zod';

/**
 * Checks the quick-add shortcut as it is stored and sent: `''` (off), or modifiers and one key
 * joined by `+`, as Electron spells them. Whether a shortcut is one a person can use is checked
 * where it is set ({@link isUsableAccelerator}).
 */
export const quickAddShortcutSchema: ZodType<string> = z
  .string()
  .max(64)
  .regex(/^$|^[A-Za-z]+(\+[A-Za-z]+)*\+([A-Za-z0-9]{1,9}|[-=[\];',./\\`])$/);
