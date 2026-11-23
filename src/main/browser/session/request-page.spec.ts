import { describe, expect, it } from 'vitest';

import { requestPage, type PageRequest } from './request-page';

const left: string = 'https://left.example/';
const next: string = 'https://next.example/';

function request(overrides: Partial<PageRequest>): PageRequest {
  return {
    url: 'https://tracker.example/ping',
    resourceType: 'ping',
    webContents: { getURL: (): string => next },
    ...overrides,
  };
}

describe('requestPage', (): void => {
  it('is the page in the tab, for a request from its own frames', (): void => {
    const frame: PageRequest['frame'] = { url: 'https://embed.example/', detached: false, top: { url: next } };
    expect(requestPage(request({ frame }))).toEqual({ url: next, tabUrl: next, isShowing: true });
  });

  it('is the page that was left, for a ping it sends while the next one shows', (): void => {
    const frame: PageRequest['frame'] = { url: left, detached: true, top: { url: left } };
    expect(requestPage(request({ frame }))).toEqual({ url: left, tabUrl: next, isShowing: false });
  });

  it('is the page being opened, for the tab’s own document', (): void => {
    expect(requestPage(request({ url: left, resourceType: 'mainFrame' })).url).toBe(left);
  });

  it('falls back to the tab, but is not counted as showing, once the frame has gone', (): void => {
    expect(requestPage(request({ frame: null }))).toEqual({ url: next, tabUrl: next, isShowing: false });
    const gone: PageRequest['frame'] = {
      url: left,
      top: null,
      get detached(): boolean {
        throw new Error('Render frame was disposed');
      },
    };
    expect(requestPage(request({ frame: gone }))).toEqual({ url: next, tabUrl: next, isShowing: false });
  });

  it('is the tab, for a frame with no address yet or a request no frame made', (): void => {
    const frame: PageRequest['frame'] = { url: '', detached: false, top: null };
    expect(requestPage(request({ frame })).url).toBe(next);
    expect(requestPage(request({}))).toEqual({ url: next, tabUrl: next, isShowing: true });
  });
});
