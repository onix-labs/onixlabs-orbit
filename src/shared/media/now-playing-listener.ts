import type { NowPlayingState } from './now-playing-state';

/** Hears a window's media player change. */
export type NowPlayingListener = (state: NowPlayingState) => void;
