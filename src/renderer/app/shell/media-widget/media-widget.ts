import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  signal,
  type Signal,
  type WritableSignal,
} from '@angular/core';
import { Icon } from '@pebble/components/icon/icon';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import { NowPlayingCommand } from '@shared/media/now-playing-command';
import { NowPlayingSourceKind } from '@shared/media/now-playing-source-kind';
import type { NowPlayingState } from '@shared/media/now-playing-state';
import type { NowPlayingTrack } from '@shared/media/now-playing-track';

import { OrbitBridge } from '../../core/platform/orbit-bridge';

/**
 * The media player at the end of the title strip: whenever a tab or docked app has played sound,
 * wherever the user is in Orbit, it shows what plays (the page that most recently started) with
 * play or pause, previous and next track, and mute. It shows the track's artwork, else the page's
 * icon, never a title (that is the picture's hover label); clicking the picture goes to the page. Next and
 * previous are greyed out when the page doesn't offer them. The main process says what each window
 * may show, so a private window's sound appears in that window alone. Hover labels are the system's
 * own (`title`), not Pebble's: a Pebble tooltip would drop below the strip, behind the page.
 */
@Component({
  selector: 'app-media-widget',
  imports: [Icon],
  templateUrl: './media-widget.html',
  styleUrl: './media-widget.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MediaWidget {
  protected readonly commands: typeof NowPlayingCommand = NowPlayingCommand;
  protected readonly track: Signal<NowPlayingTrack | undefined>;
  protected readonly label: Signal<string>;
  protected readonly showLabel: Signal<string>;
  private readonly state: WritableSignal<NowPlayingState> = signal<NowPlayingState>({ track: undefined });

  public constructor(
    private readonly bridge: OrbitBridge,
    destroyRef: DestroyRef,
  ) {
    this.track = computed<NowPlayingTrack | undefined>((): NowPlayingTrack | undefined => this.state().track);
    this.label = computed<string>((): string => {
      const track: NowPlayingTrack | undefined = this.track();
      if (track === undefined) {
        return '';
      }
      return track.artist === '' ? track.title : `${track.title} — ${track.artist}`;
    });
    this.showLabel = computed<string>((): string =>
      this.track()?.kind === NowPlayingSourceKind.App ? 'Go to the app playing' : 'Go to the tab playing',
    );
    const unsubscribe: Unsubscribe = bridge.media.onNowPlayingChanged((state: NowPlayingState): void => {
      this.state.set(state);
    });
    destroyRef.onDestroy(unsubscribe);
    void this.load();
  }

  protected async run(command: NowPlayingCommand): Promise<void> {
    this.state.set(await this.bridge.media.run({ command }));
  }

  private async load(): Promise<void> {
    this.state.set(await this.bridge.media.getNowPlaying());
  }
}
