import * as z from 'zod';
import type { ZodType } from 'zod';

import type { TabId } from './tab-id';
import { tabIdSchema } from './tab-id-schema';

/** The drag data type a tab dragged out of a strip carries: its id. */
export const tabDragType: string = 'application/x-orbit-tab';

/** A tab dropped on another window's strip, at a place in it. */
export interface TabDrop {
  readonly tabId: TabId;
  readonly index: number;
}

/** A tab dragged out of its window and dropped where no window took it, at a point on the screen. */
export interface TabDragOut {
  readonly tabId: TabId;
  readonly x: number;
  readonly y: number;
}

export const tabDropSchema: ZodType<TabDrop> = z.strictObject({
  tabId: tabIdSchema,
  index: z.number().int().min(0).max(10_000),
});

export const tabDragOutSchema: ZodType<TabDragOut> = z.strictObject({
  tabId: tabIdSchema,
  x: z.number().min(-100_000).max(100_000),
  y: z.number().min(-100_000).max(100_000),
});
