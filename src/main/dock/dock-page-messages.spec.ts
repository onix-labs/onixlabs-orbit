import type { DockPageBadge } from '@shared/dock/dock-page-badge';
import type { DockPageNotification } from '@shared/dock/dock-page-notification';
import { IpcChannel } from '@shared/ipc/ipc-channel';
import { describe, expect, it } from 'vitest';

import { AppLogger } from '../logging/app-logger';
import { LogLevel } from '../logging/log-level';
import { DockPageMessages } from './dock-page-messages';
import type { DockPageReports } from './dock-page-reports';
import type { PageMessage } from './page-message';
import type { PageMessageListener } from './page-message-listener';
import { PageMessagePort } from './page-message-port';

class FakePort extends PageMessagePort {
  private readonly listeners: Map<IpcChannel, PageMessageListener> = new Map<IpcChannel, PageMessageListener>();

  public on(channel: IpcChannel, listener: PageMessageListener): void {
    this.listeners.set(channel, listener);
  }

  public send(channel: IpcChannel, message: PageMessage): void {
    this.listeners.get(channel)?.(message);
  }
}

class RecordingDock implements DockPageReports {
  public readonly notifications: Array<DockPageNotification> = [];
  public readonly badges: Array<DockPageBadge> = [];

  public isDockPage(contentsId: number): boolean {
    return contentsId === 7;
  }

  public notify(_contentsId: number, notification: DockPageNotification): void {
    this.notifications.push(notification);
  }

  public setBadge(_contentsId: number, badge: DockPageBadge): void {
    this.badges.push(badge);
  }
}

function listen(dock: RecordingDock): FakePort {
  const port: FakePort = new FakePort();
  new DockPageMessages(port, dock, new AppLogger([], LogLevel.Error)).listen();
  return port;
}

const notification: DockPageNotification = { id: 'n-1', title: 'Ada', body: 'Lunch?', isSilent: false };

describe('DockPageMessages', (): void => {
  it('passes on a notification from the top frame of a docked page', (): void => {
    const dock: RecordingDock = new RecordingDock();
    listen(dock).send(IpcChannel.DockPageNotification, { senderId: 7, isTopFrame: true, payload: notification });
    expect(dock.notifications).toEqual([notification]);
  });

  it('passes on a badge', (): void => {
    const dock: RecordingDock = new RecordingDock();
    listen(dock).send(IpcChannel.DockPageBadge, { senderId: 7, isTopFrame: true, payload: { count: 3 } });
    expect(dock.badges).toEqual([{ count: 3 }]);
  });

  it('ignores other pages, embedded frames and messages that break the contract', (): void => {
    const dock: RecordingDock = new RecordingDock();
    const port: FakePort = listen(dock);
    port.send(IpcChannel.DockPageNotification, { senderId: 8, isTopFrame: true, payload: notification });
    port.send(IpcChannel.DockPageNotification, { senderId: 7, isTopFrame: false, payload: notification });
    port.send(IpcChannel.DockPageNotification, {
      senderId: 7,
      isTopFrame: true,
      payload: { ...notification, title: 'x'.repeat(1000) },
    });
    port.send(IpcChannel.DockPageBadge, { senderId: 7, isTopFrame: true, payload: { count: -1 } });
    expect(dock.notifications).toEqual([]);
    expect(dock.badges).toEqual([]);
  });
});
