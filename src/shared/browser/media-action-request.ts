import type { MediaAction } from './media-action';

/**
 * The main process asking a page's preload to act on the video or sound last right-clicked in it.
 */
export interface MediaActionRequest {
  readonly action: MediaAction;
}
