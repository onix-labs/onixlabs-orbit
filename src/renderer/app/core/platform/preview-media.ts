import type { MediaApi } from '@shared/ipc/media-api';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { NowPlayingCommand } from '@shared/media/now-playing-command';
import type { NowPlayingListener } from '@shared/media/now-playing-listener';
import type { NowPlayingRequest } from '@shared/media/now-playing-request';
import type { NowPlayingState } from '@shared/media/now-playing-state';

/**
 * The media player for {@link PreviewOrbitBridge}: nothing plays until a test calls {@link show};
 * the buttons are recorded in {@link commands}.
 */
export class PreviewMedia implements MediaApi {
  public readonly commands: Array<NowPlayingCommand> = [];
  private state: NowPlayingState = { track: undefined };
  private readonly listeners: Set<NowPlayingListener> = new Set<NowPlayingListener>();

  public async getNowPlaying(): Promise<NowPlayingState> {
    return Promise.resolve(this.state);
  }

  public async run(request: NowPlayingRequest): Promise<NowPlayingState> {
    this.commands.push(request.command);
    return Promise.resolve(this.state);
  }

  public onNowPlayingChanged(listener: NowPlayingListener): Unsubscribe {
    this.listeners.add(listener);
    return (): void => {
      this.listeners.delete(listener);
    };
  }

  /** Shows a test's state, as the main process would push it. */
  public show(state: NowPlayingState): void {
    this.state = state;
    for (const listener of this.listeners) {
      listener(state);
    }
  }
}
