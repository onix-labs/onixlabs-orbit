import * as z from 'zod';
import type { ZodType } from 'zod';

/** One command in the application menu and its keyboard shortcut, for Settings › Shortcuts. */
export interface ShortcutEntry {
  /** The command, such as `new-tab` or `show-tab:3`. */
  readonly id: string;
  readonly label: string;
  /** The menu it is in, such as "File". */
  readonly menu: string;
  /** Its shortcut now, as Electron spells it, or `undefined` for none. */
  readonly accelerator?: string | undefined;
  /** Its shortcut before any change. */
  readonly defaultAccelerator?: string | undefined;
}

/** A change to one shortcut: a new one, `''` for none, or `null` to put the default back. */
export interface ShortcutChange {
  readonly id: string;
  readonly accelerator: string | null;
}

/** Whether the menu's shortcuts wait while Settings takes new keys. */
export interface ShortcutPause {
  readonly isPaused: boolean;
}

/** The shortcuts after a change, and why it was refused, if it was. */
export interface ShortcutChangeResult {
  readonly shortcuts: ReadonlyArray<ShortcutEntry>;
  readonly problem?: string | undefined;
}

const accelerator: z.ZodString = z.string().max(80);

export const shortcutEntriesSchema: ZodType<ReadonlyArray<ShortcutEntry>> = z
  .array(
    z.strictObject({
      id: z.string().max(80),
      label: z.string().max(200),
      menu: z.string().max(100),
      accelerator: accelerator.optional(),
      defaultAccelerator: accelerator.optional(),
    }),
  )
  .max(500);

export const shortcutChangeSchema: ZodType<ShortcutChange> = z.strictObject({
  id: z.string().min(1).max(80),
  accelerator: accelerator.nullable(),
});

export const shortcutChangeResultSchema: ZodType<ShortcutChangeResult> = z.strictObject({
  shortcuts: shortcutEntriesSchema,
  problem: z.string().max(300).optional(),
});
