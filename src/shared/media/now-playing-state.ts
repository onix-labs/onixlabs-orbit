import type { NowPlayingTrack } from './now-playing-track';

/** What one window's media player shows: a track, or nothing when nothing has played. */
export interface NowPlayingState {
  readonly track: NowPlayingTrack | undefined;
}
