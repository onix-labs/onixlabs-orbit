// @vitest-environment jsdom
import { PageChannel } from '@shared/ipc/page-channel';
import { beforeEach, describe, expect, it } from 'vitest';

import { answerMediaActions } from './answer-media-actions';
import type { MediaActionPort } from './media-action-port';
import type { PageMessageListener } from './page-message-listener';

const mediaChannel: string = PageChannel.MediaAction;

class FakePort implements MediaActionPort {
  public listener: PageMessageListener | undefined = undefined;

  public on(channel: string, listener: PageMessageListener): void {
    if (channel === mediaChannel) {
      this.listener = listener;
    }
  }

  public deliver(payload: unknown): void {
    this.listener?.({}, payload);
  }
}

describe('answerMediaActions', (): void => {
  let port: FakePort;
  let video: HTMLVideoElement;

  beforeEach((): void => {
    document.body.innerHTML = '<video></video><p>Text</p>';
    const found: HTMLVideoElement | null = document.querySelector('video');
    if (found === null) {
      throw new Error('No video.');
    }
    video = found;
    port = new FakePort();
  });

  it('mutes, loops and shows the controls of the video right-clicked', (): void => {
    answerMediaActions(port, window, (): boolean => true);
    video.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, composed: true }));

    port.deliver({ action: 'mute' });
    port.deliver({ action: 'loop-on' });
    port.deliver({ action: 'show-controls' });

    expect(video.muted).toBe(true);
    expect(video.loop).toBe(true);
    expect(video.controls).toBe(true);
  });

  it('does nothing after a right-click elsewhere, or for a message it doesn’t know', (): void => {
    answerMediaActions(port, window, (): boolean => true);
    video.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, composed: true }));
    port.deliver({ action: 'explode' });
    document.querySelector('p')?.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, composed: true }));

    port.deliver({ action: 'mute' });

    expect(video.muted).toBe(false);
  });

  it('ignores a right-click the page made up', (): void => {
    answerMediaActions(port, window);
    video.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, composed: true }));

    port.deliver({ action: 'mute' });

    expect(video.muted).toBe(false);
  });
});
