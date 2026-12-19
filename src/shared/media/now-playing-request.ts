import type { NowPlayingCommand } from './now-playing-command';

/** A window asks its media player's sound to do something. */
export interface NowPlayingRequest {
  readonly command: NowPlayingCommand;
}
