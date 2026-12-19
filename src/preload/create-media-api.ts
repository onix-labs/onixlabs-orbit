import {
  getNowPlayingContract,
  nowPlayingChangedContract,
  runNowPlayingCommandContract,
} from '@shared/ipc/contracts/now-playing-contracts';
import type { MediaApi } from '@shared/ipc/media-api';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { NowPlayingListener } from '@shared/media/now-playing-listener';
import type { NowPlayingRequest } from '@shared/media/now-playing-request';
import type { NowPlayingState } from '@shared/media/now-playing-state';

import { createInvoker } from './create-invoker';
import { createSubscriber } from './create-subscriber';
import type { Invoker } from './invoker';
import type { IpcRendererPort } from './ipc-renderer-port';
import type { Subscriber } from './subscriber';

/**
 * Builds the media part of `window.orbit`.
 * @param port The channel to the main process.
 * @returns Returns the API.
 */
export function createMediaApi(port: IpcRendererPort): MediaApi {
  const getNowPlaying: Invoker<undefined, NowPlayingState> = createInvoker(port, getNowPlayingContract);
  const run: Invoker<NowPlayingRequest, NowPlayingState> = createInvoker(port, runNowPlayingCommandContract);
  const onChanged: Subscriber<NowPlayingState> = createSubscriber(port, nowPlayingChangedContract);
  return {
    getNowPlaying: async (): Promise<NowPlayingState> => getNowPlaying(undefined),
    run: async (request: NowPlayingRequest): Promise<NowPlayingState> => run(request),
    onNowPlayingChanged: (listener: NowPlayingListener): Unsubscribe => onChanged(listener),
  };
}
