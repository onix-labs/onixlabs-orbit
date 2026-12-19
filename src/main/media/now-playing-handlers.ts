import {
  getNowPlayingContract,
  nowPlayingChangedContract,
  runNowPlayingCommandContract,
} from '@shared/ipc/contracts/now-playing-contracts';
import { pageMediaSessionContract } from '@shared/ipc/contracts/page-media-session-contracts';
import type { NowPlayingRequest } from '@shared/media/now-playing-request';
import type { NowPlayingState } from '@shared/media/now-playing-state';
import type { PageMediaSession } from '@shared/media/page-media-session';

import type { EventPublisher } from '../ipc/event-publisher';
import type { IpcInvocation } from '../ipc/ipc-invocation';
import type { IpcRegistry } from '../ipc/ipc-registry';
import type { PageMessage } from '../ipc/page-message';
import type { NowPlaying } from './now-playing';

/**
 * Connects the media player to Orbit's windows and to the pages' preloads. A window that asks what
 * its player shows is told of every change after, each window only what it may show (a private
 * window's pages go to that window alone). What a page's preload says about its track is taken
 * from its top frame only, checked again against the contract.
 */
export class NowPlayingHandlers {
  private readonly windows: Set<number> = new Set<number>();

  public constructor(
    private readonly nowPlaying: NowPlaying,
    private readonly events: EventPublisher,
  ) {}

  public register(registry: IpcRegistry): void {
    registry.handle(
      getNowPlayingContract,
      async (_request: unknown, sender: IpcInvocation): Promise<NowPlayingState> => {
        this.windows.add(sender.senderId);
        return Promise.resolve(this.nowPlaying.stateFor(sender.senderId));
      },
    );
    registry.handle(
      runNowPlayingCommandContract,
      async (request: NowPlayingRequest, sender: IpcInvocation): Promise<NowPlayingState> => {
        this.nowPlaying.run(sender.senderId, request.command);
        return Promise.resolve(this.nowPlaying.stateFor(sender.senderId));
      },
    );
    registry.listenToPages(pageMediaSessionContract, (session: PageMediaSession, message: PageMessage): void => {
      if (message.isTopFrame) {
        this.nowPlaying.described(message.senderId, session);
      }
    });
    this.nowPlaying.onChanged((): void => {
      for (const windowId of this.windows) {
        this.events.publishTo(nowPlayingChangedContract, windowId, this.nowPlaying.stateFor(windowId));
      }
    });
  }

  /** A window closed: it is told nothing more. */
  public windowClosed(windowId: number): void {
    this.windows.delete(windowId);
  }
}
