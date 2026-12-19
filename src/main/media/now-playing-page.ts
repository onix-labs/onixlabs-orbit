import type { NowPlayingSourceKind } from '@shared/media/now-playing-source-kind';

import type { NowPlayingControls } from './now-playing-controls';

/** A page whose sound the media player may show: a tab's or a docked app's. */
export interface NowPlayingPage {
  readonly contentsId: number;
  readonly kind: NowPlayingSourceKind;
  /**
   * The private window the page belongs to, whose media player alone may show it; `undefined` for
   * pages any window may show (ordinary tabs and docked apps).
   */
  readonly privateWindowId: number | undefined;
  readonly controls: NowPlayingControls;
}
