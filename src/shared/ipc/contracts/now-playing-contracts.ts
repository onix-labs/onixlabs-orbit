import type { NowPlayingRequest } from '../../media/now-playing-request';
import { nowPlayingRequestSchema, nowPlayingStateSchema } from '../../media/now-playing-schemas';
import type { NowPlayingState } from '../../media/now-playing-state';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { EventContract } from '../event-contract';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/** Reads what the asking window's media player shows, and keeps the window told of changes. */
export const getNowPlayingContract: InvokeContract<EmptyRequest, NowPlayingState> = {
  channel: IpcChannel.MediaGetNowPlaying,
  request: emptyRequestSchema,
  response: nowPlayingStateSchema,
};

/** The media player's buttons: play or pause, next, previous, mute, or go to the page. */
export const runNowPlayingCommandContract: InvokeContract<NowPlayingRequest, NowPlayingState> = {
  channel: IpcChannel.MediaRunCommand,
  request: nowPlayingRequestSchema,
  response: nowPlayingStateSchema,
};

/** Tells one window its media player changed. Each window is told only what it may show. */
export const nowPlayingChangedContract: EventContract<NowPlayingState> = {
  channel: IpcChannel.MediaNowPlayingChanged,
  payload: nowPlayingStateSchema,
};
