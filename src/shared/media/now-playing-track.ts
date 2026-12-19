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
  /** The track's picture, as the page gives it. */
  readonly artworkUrl: string | undefined;
  /** The page's own icon, shown when there is no artwork. */
  readonly iconUrl: string | undefined;
  readonly isPlaying: boolean;
  readonly isMuted: boolean;
  readonly canGoNext: boolean;
  readonly canGoPrevious: boolean;
}
