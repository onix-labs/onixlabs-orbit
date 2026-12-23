import { beforeEach, describe, expect, it } from 'vitest';

import { createSilentLogger } from '../../testing/create-silent-logger';
import { checkFilterList, maximumFilterListBytes } from './check-filter-list';
import { ContentBlocker } from './content-blocker';
import { FilterListFetcher } from './filter-list-fetcher';
import { FilterListFiles } from './filter-list-files';
import type { FilterListSource } from './filter-list-source';
import { FilterListUpdater } from './filter-list-updater';
import { InProcessFilterEngineBuilder } from './in-process-filter-engine-builder';

const source: FilterListSource = { name: 'testlist', url: 'https://lists.example/testlist.txt', title: 'TestList' };

// A whole list: the header, then enough rules to be a real list, one of which names the test host.
function wholeList(blockedHost: string, title: string = 'TestList'): string {
  const rules: Array<string> = [`||${blockedHost}^`];
  for (let index: number = 0; index < 6000; index++) {
    rules.push(`||filler-${String(index)}.example^`);
  }
  return [`[Adblock Plus 2.0]`, `! Title: ${title}`, '! Version: 1', 'example.com##.ad', ...rules].join('\n');
}

class MemoryFiles extends FilterListFiles {
  public readonly fetched: Map<string, { text: string; keptAt: number }> = new Map<
    string,
    { text: string; keptAt: number }
  >();

  public constructor(private readonly shipped: string) {
    super();
  }

  public async readShipped(): Promise<string> {
    return Promise.resolve(this.shipped);
  }

  public async readFetched(name: string): Promise<{ readonly text: string; readonly keptAt: number } | undefined> {
    return Promise.resolve(this.fetched.get(name));
  }

  public async writeFetched(name: string, text: string): Promise<void> {
    this.fetched.set(name, { text, keptAt: 0 });
    await Promise.resolve();
  }
}

class FakeFetcher extends FilterListFetcher {
  public answer: string | undefined = undefined;
  public failure: Error | undefined = undefined;
  public asked: number = 0;

  public async fetch(_url: string, maximumBytes: number): Promise<string | undefined> {
    this.asked++;
    if (this.failure !== undefined) {
      throw this.failure;
    }
    // As the real fetcher does, a download larger than a list can be is given up on.
    return Promise.resolve(
      this.answer !== undefined && Buffer.byteLength(this.answer) > maximumBytes ? undefined : this.answer,
    );
  }
}

function blocks(blocker: ContentBlocker, host: string): boolean {
  return blocker.shouldBlock(
    { url: `https://${host}/x.js`, pageUrl: 'https://news.example/', resourceType: 'script' },
    (): boolean => false,
  );
}

describe('FilterListUpdater', (): void => {
  let files: MemoryFiles;
  let fetcher: FakeFetcher;
  let blocker: ContentBlocker;
  let updater: FilterListUpdater;
  let time: number;

  beforeEach((): void => {
    time = 10 * 24 * 60 * 60 * 1000;
    files = new MemoryFiles(checkFilterList(wholeList('shipped.example'), source) ?? '');
    fetcher = new FakeFetcher();
    blocker = new ContentBlocker();
    updater = new FilterListUpdater(
      [source],
      files,
      fetcher,
      new InProcessFilterEngineBuilder(),
      blocker,
      createSilentLogger(),
      (): number => time,
    );
  });

  it('blocks with the shipped list at first', async (): Promise<void> => {
    await updater.start();
    updater.stop();
    expect(blocks(blocker, 'shipped.example')).toBe(true);
  });

  it('blocks with a newer list once fetched and checked, and keeps it', async (): Promise<void> => {
    await updater.start();
    updater.stop();
    fetcher.answer = wholeList('newer.example');
    expect(await updater.refresh()).toBe(1);
    expect(blocks(blocker, 'newer.example')).toBe(true);
    expect(blocks(blocker, 'shipped.example')).toBe(false);
    // Page rules are never kept.
    expect(files.fetched.get('testlist')?.text).not.toContain('##');
  });

  it('fetches a list only once its kept copy is out of date', async (): Promise<void> => {
    files.fetched.set('testlist', { text: wholeList('kept.example'), keptAt: time - 1000 });
    expect(await updater.refresh()).toBe(0);
    expect(fetcher.asked).toBe(0);
  });

  describe('against a damaged or hostile download', (): void => {
    async function refreshWith(answer: string | undefined): Promise<void> {
      await updater.start();
      updater.stop();
      fetcher.answer = answer;
      expect(await updater.refresh()).toBe(0);
      expect(files.fetched.size).toBe(0);
      expect(blocks(blocker, 'shipped.example')).toBe(true);
    }

    it('keeps the list it has when the download is cut short', async (): Promise<void> => {
      await refreshWith(wholeList('evil.example').slice(0, 2000));
    });

    it('keeps the list it has when the download is something else', async (): Promise<void> => {
      await refreshWith('<!doctype html><html><body>Captive portal</body></html>');
      await refreshWith(wholeList('evil.example', 'SomeOtherList'));
      await refreshWith('');
    });

    it('keeps the list it has when the download is larger than a list can be', async (): Promise<void> => {
      await refreshWith(`${wholeList('evil.example')}\n${'x'.repeat(maximumFilterListBytes)}`);
    });

    it('keeps the list it has when the fetch fails', async (): Promise<void> => {
      await updater.start();
      updater.stop();
      fetcher.failure = new Error('offline');
      expect(await updater.refresh()).toBe(0);
      expect(blocks(blocker, 'shipped.example')).toBe(true);
    });

    it('never blocks with a kept copy changed on disk', async (): Promise<void> => {
      files.fetched.set('testlist', { text: '[Adblock Plus 2.0]\n! Title: TestList\n||news.example^', keptAt: time });
      await updater.start();
      updater.stop();
      expect(blocks(blocker, 'shipped.example')).toBe(true);
    });
  });
});
