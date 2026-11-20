import type { ZodType } from 'zod';

import type { IpcChannel } from './ipc-channel';

/**
 * A one-way message between the main process and a web page's own small preload (not one of
 * Orbit's windows). Web pages are never trusted: the main process accepts such a message only from
 * a page it created for that purpose, checks it, and never lets it do more than report.
 */
export interface PageMessageContract<TPayload> {
  readonly channel: IpcChannel;
  readonly payload: ZodType<TPayload>;
}
