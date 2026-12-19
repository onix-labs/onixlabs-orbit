/**
 * What a page says about the sound it plays, through the Media Session API: the track, and which
 * of Orbit's buttons it answers. Untrusted: the page wrote all of it.
 */
export interface PageMediaSession {
  readonly title: string;
  readonly artist: string;
  readonly album: string;
  /** An `https:` or `data:image/` address, or `undefined` when the page gave none Orbit accepts. */
  readonly artworkUrl: string | undefined;
  readonly canPlay: boolean;
  readonly canPause: boolean;
  readonly canGoNext: boolean;
  readonly canGoPrevious: boolean;
}
