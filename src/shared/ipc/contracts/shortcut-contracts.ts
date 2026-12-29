import {
  type ShortcutChange,
  type ShortcutChangeResult,
  shortcutChangeResultSchema,
  shortcutChangeSchema,
  type ShortcutEntry,
  shortcutEntriesSchema,
} from '../../menus/shortcut-entry';
import * as z from 'zod';

import type { ShortcutPause } from '../../menus/shortcut-entry';
import { emptyRequestSchema } from '../empty-request-schema';
import { emptyResponseSchema } from '../empty-response-schema';
import type { EmptyResponse } from '../empty-response';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/** The application menu's commands and their keyboard shortcuts, for Settings › Shortcuts. */
export const listShortcutsContract: InvokeContract<EmptyRequest, ReadonlyArray<ShortcutEntry>> = {
  channel: IpcChannel.ShortcutsList,
  request: emptyRequestSchema,
  response: shortcutEntriesSchema,
};

/** Gives a command another shortcut, none, or its own back; a clash is refused with the reason. */
export const changeShortcutContract: InvokeContract<ShortcutChange, ShortcutChangeResult> = {
  channel: IpcChannel.ShortcutsChange,
  request: shortcutChangeSchema,
  response: shortcutChangeResultSchema,
};

/** While Settings waits for new keys, the menu's shortcuts wait too, so the keys reach it. */
export const pauseShortcutsContract: InvokeContract<ShortcutPause, EmptyResponse> = {
  channel: IpcChannel.ShortcutsPause,
  request: z.strictObject({ isPaused: z.boolean() }),
  response: emptyResponseSchema,
};

/** Puts every shortcut back as it was. */
export const resetShortcutsContract: InvokeContract<EmptyRequest, ReadonlyArray<ShortcutEntry>> = {
  channel: IpcChannel.ShortcutsReset,
  request: emptyRequestSchema,
  response: shortcutEntriesSchema,
};
