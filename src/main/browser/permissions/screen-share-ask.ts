/**
 * A page asking to be shown a screen or window (`getDisplayMedia`).
 */
export interface ScreenShareAsk {
  /** The page that asked, by its web contents. */
  readonly contentsId: number;
  /** The origin of the frame that asked, which the user is told. */
  readonly origin: string;
}
