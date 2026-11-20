import { PageChannel } from '@shared/ipc/page-channel';
import { describe, expect, it } from 'vitest';

import type { DockPageOutgoing } from './dock-page-outgoing';
import { readDockPageMessage } from './read-dock-page-message';

describe('readDockPageMessage', (): void => {
  it('reads a notification', (): void => {
    const message: DockPageOutgoing | undefined = readDockPageMessage(
      JSON.stringify({ kind: 'notification', id: 'n-1', title: 'Ada', body: 'Lunch?', isSilent: false }),
    );
    expect(message).toEqual({
      channel: PageChannel.DockPageNotification,
      payload: { id: 'n-1', title: 'Ada', body: 'Lunch?', isSilent: false },
    });
  });

  it('reads a badge with and without a count', (): void => {
    expect(readDockPageMessage(JSON.stringify({ kind: 'badge', count: 4.7 }))?.payload).toEqual({ count: 4 });
    expect(readDockPageMessage(JSON.stringify({ kind: 'badge', count: null }))?.payload).toEqual({
      count: undefined,
    });
  });

  it('drops anything else', (): void => {
    expect(readDockPageMessage('not json')).toBeUndefined();
    expect(readDockPageMessage(JSON.stringify({ kind: 'open-file' }))).toBeUndefined();
    expect(readDockPageMessage(42)).toBeUndefined();
    expect(readDockPageMessage('x'.repeat(5000))).toBeUndefined();
  });
});
