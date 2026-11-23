import { tabRequestSchema } from '../../browser/tab-request-schema';
import type { TabRequest } from '../../browser/tab-request';
import { type TabDragOut, tabDragOutSchema, type TabDrop, tabDropSchema } from '../../browser/tab-drag';
import { emptyResponseSchema } from '../empty-response-schema';
import type { EmptyResponse } from '../empty-response';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * A window's strip started dragging one of its tabs. Only a drag Orbit's own strip started can move
 * a tab, so drag data a web page made up moves nothing.
 */
export const startTabDragContract: InvokeContract<TabRequest, EmptyResponse> = {
  channel: IpcChannel.BrowserStartTabDrag,
  request: tabRequestSchema,
  response: emptyResponseSchema,
};

/** A tab from another window was dropped on this window's strip: it moves here, page and all. */
export const dropTabContract: InvokeContract<TabDrop, EmptyResponse> = {
  channel: IpcChannel.BrowserDropTab,
  request: tabDropSchema,
  response: emptyResponseSchema,
};

/** One of this window's tabs was dragged out where no window took it: it opens in a new window there. */
export const dragTabOutContract: InvokeContract<TabDragOut, EmptyResponse> = {
  channel: IpcChannel.BrowserDragTabOut,
  request: tabDragOutSchema,
  response: emptyResponseSchema,
};
