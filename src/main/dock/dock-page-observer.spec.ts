import { describe, expect, it } from 'vitest';

import type { PageViewState } from '../browser/page-view-state';
import { AppLogger } from '../logging/app-logger';
import { LogLevel } from '../logging/log-level';
import { DockPageObserver } from './dock-page-observer';

describe('DockPageObserver', (): void => {
  const states: Array<PageViewState> = [];
  const opened: Array<string> = [];
  const navigated: Array<string> = [];
  const observer: DockPageObserver = new DockPageObserver(
    (state: PageViewState): void => {
      states.push(state);
    },
    (url: string): void => {
      opened.push(url);
    },
    (url: string): void => {
      navigated.push(url);
    },
    new AppLogger([], LogLevel.Error),
  );

  it('passes on the page’s state, audible or not', (): void => {
    const state: PageViewState = {
      url: 'https://app.slack.com/',
      title: 'Slack',
      faviconUrl: undefined,
      isLoading: false,
      canGoBack: false,
      canGoForward: false,
      isAudible: true,
    };
    observer.changed(state);
    expect(states).toEqual([state]);
  });

  it('passes on each page it arrives at', (): void => {
    observer.navigated('https://app.slack.com/client');
    expect(navigated).toEqual(['https://app.slack.com/client']);
  });

  it('opens new-window links whether or not the page asked for them behind', (): void => {
    observer.openRequested({ url: 'https://a.example/', inBackground: false });
    observer.openRequested({ url: 'https://b.example/', inBackground: true });
    expect(opened).toEqual(['https://a.example/', 'https://b.example/']);
  });

  it('ignores what only the browser’s tabs use', (): void => {
    observer.loadFailed({ code: -105, description: 'ERR_NAME_NOT_RESOLVED', url: 'https://nowhere.example/' });
    observer.navigationStarted('https://a.example/');
    observer.found({ activeMatch: 1, matches: 2 });
    expect(states).toHaveLength(1);
    expect(opened).toHaveLength(2);
  });
});
