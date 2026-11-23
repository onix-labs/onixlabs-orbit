// @vitest-environment jsdom
import { PageChannel } from '@shared/ipc/page-channel';
import { describe, expect, it } from 'vitest';

import { reportHistoryButtons } from './report-history-buttons';

describe('reportHistoryButtons', (): void => {
  it('says when the mouse’s back or forward button was really pressed', (): void => {
    const sent: Array<unknown> = [];
    const port: { send(channel: string, payload: unknown): void } = {
      send: (channel: string, payload: unknown): void => {
        sent.push({ channel, payload });
      },
    };
    const target: EventTarget = new EventTarget();
    reportHistoryButtons(port, target, (): boolean => true);
    target.dispatchEvent(new MouseEvent('mouseup', { button: 3 }));
    target.dispatchEvent(new MouseEvent('mouseup', { button: 4 }));
    target.dispatchEvent(new MouseEvent('mouseup', { button: 0 }));
    expect(sent).toEqual([
      { channel: PageChannel.HistoryButton, payload: { isBack: true } },
      { channel: PageChannel.HistoryButton, payload: { isBack: false } },
    ]);
  });

  it('ignores presses the page made up', (): void => {
    const sent: Array<unknown> = [];
    reportHistoryButtons({ send: (): number => sent.push(1) }, window);
    window.dispatchEvent(new MouseEvent('mouseup', { button: 3 }));
    expect(sent).toEqual([]);
  });
});
