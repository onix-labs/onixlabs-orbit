import type { PageMediaAction } from '@shared/media/page-media-action';

import type { ElectronPageView } from '../browser/electron-page-view';
import { NowPlayingControls } from '../media/now-playing-controls';

/** Brings a docked app forward in a window, by its page. */
export type DockPageShower = (contentsId: number, windowId: number) => void;

/**
 * {@link NowPlayingControls} for a docked app's page: muted on its web contents (a docked app has
 * no tab to show it), and brought forward in the window whose media player asked.
 */
export class AppNowPlayingControls extends NowPlayingControls {
  public constructor(
    private readonly view: ElectronPageView,
    private readonly showPage: DockPageShower,
  ) {
    super();
  }

  public send(action: PageMediaAction): void {
    this.view.sendMediaCommand(action);
  }

  public isMuted(): boolean {
    return this.view.isMuted();
  }

  public setMuted(isMuted: boolean): void {
    this.view.setMuted(isMuted);
  }

  public show(windowId: number): void {
    this.showPage(this.view.contentsId, windowId);
  }
}
