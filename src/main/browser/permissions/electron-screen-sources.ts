import { desktopCapturer, type DesktopCapturerSource } from 'electron';

import type { ScreenSource } from './screen-source';
import { ScreenSources } from './screen-sources';

/**
 * {@link ScreenSources} from Electron's `desktopCapturer`. No thumbnails or icons are made: the
 * picker lists names only, and making them is slow.
 */
export class ElectronScreenSources extends ScreenSources {
  public async list(): Promise<ReadonlyArray<ScreenSource>> {
    const sources: ReadonlyArray<DesktopCapturerSource> = await desktopCapturer.getSources({
      types: ['screen', 'window'],
      thumbnailSize: { width: 0, height: 0 },
      fetchWindowIcons: false,
    });
    return sources.map((source: DesktopCapturerSource): ScreenSource => ({ id: source.id, name: source.name }));
  }
}
