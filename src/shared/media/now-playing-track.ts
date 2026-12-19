import type { NowPlayingSourceKind } from './now-playing-source-kind';

/**
 * The sound a window's media player controls: the page that most recently started playing.
 */
export interface NowPlayingTrack {
  readonly kind: NowPlayingSourceKind;
  /** The track's title, else the page's. */
  readonly title: string;
  /** The artist, or `''`. */
  readonly artist: string;
  readonly artworkUrl: string | undefined;
  readonly isPlaying: boolean;
  readonly isMuted: boolean;
  readonly canGoNext: boolean;
  readonly canGoPrevious: boolean;
}
