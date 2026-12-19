import type { NowPlayingListener } from '../media/now-playing-listener';
import type { NowPlayingRequest } from '../media/now-playing-request';
import type { NowPlayingState } from '../media/now-playing-state';
import type { Unsubscribe } from './unsubscribe';

/**
 * The media player in the title strip: the sound a tab or docked app plays, and its buttons. Each
 * window hears only what it may show.
 */
export interface MediaApi {
  getNowPlaying(): Promise<NowPlayingState>;
  run(request: NowPlayingRequest): Promise<NowPlayingState>;
  onNowPlayingChanged(listener: NowPlayingListener): Unsubscribe;
}
