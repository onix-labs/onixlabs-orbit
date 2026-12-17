import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import { afterEach, describe, expect, it } from 'vitest';

import { PrivateWindow } from './private-window';

describe('PrivateWindow', (): void => {
  const address: string = document.location.href;

  afterEach((): void => {
    history.replaceState(null, '', address);
  });

  it('is private when the window was opened with private=1', (): void => {
    history.replaceState(null, '', '/browser?private=1');

    expect(new PrivateWindow(document).isPrivate).toBe(true);
  });

  it('is not private otherwise', (): void => {
    history.replaceState(null, '', '/browser');

    expect(new PrivateWindow(document).isPrivate).toBe(false);
  });

  it('calls back as the page goes away, until told to stop', (): void => {
    const privateWindow: PrivateWindow = new PrivateWindow(document);
    let calls: number = 0;
    const stop: Unsubscribe = privateWindow.onClosing((): void => {
      calls++;
    });

    window.dispatchEvent(new Event('pagehide'));
    stop();
    window.dispatchEvent(new Event('pagehide'));

    expect(calls).toBe(1);
  });
});
