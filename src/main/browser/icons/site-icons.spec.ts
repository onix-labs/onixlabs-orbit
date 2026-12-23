import { defaultProfileId } from '@shared/browser/profiles/default-profile-id';
import { beforeEach, describe, expect, it } from 'vitest';

import { AppLogger } from '../../logging/app-logger';
import { LogLevel } from '../../logging/log-level';
import { InProcessDatabase } from '../../storage/in-process-database';
import { Migrator } from '../../storage/migrator';
import { browserMigrations } from '../storage/browser-migrations';
import { SiteIconFetcher } from './site-icon-fetcher';
import { SiteIconStore } from './site-icon-store';
import { SiteIcons } from './site-icons';

const png: string = 'data:image/png;base64,iVBORw0KGgo=';

class ScriptedFetcher extends SiteIconFetcher {
  public readonly asked: Array<string> = [];
  public readonly answers: Map<string, string> = new Map<string, string>();

  public async fetch(url: string): Promise<string | undefined> {
    this.asked.push(url);
    return Promise.resolve(this.answers.get(url));
  }
}

async function settle(): Promise<void> {
  for (let turn: number = 0; turn < 5; turn++) {
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
  }
}

describe('SiteIcons', (): void => {
  let database: InProcessDatabase;
  let fetcher: ScriptedFetcher;
  let icons: SiteIcons;
  const logger: AppLogger = new AppLogger([], LogLevel.Error);

  beforeEach(async (): Promise<void> => {
    database = new InProcessDatabase();
    await new Migrator(database, browserMigrations).migrate();
    fetcher = new ScriptedFetcher();
    icons = new SiteIcons(new SiteIconStore(database, defaultProfileId), fetcher, logger, (): number => 1);
    await icons.load();
  });

  it('keeps the icon a page shows, once per site, and across a restart', async (): Promise<void> => {
    fetcher.answers.set('https://github.com/favicon.svg', png);
    icons.seen('https://github.com/onix-labs', 'https://github.com/favicon.svg');
    icons.seen('https://github.com/settings', 'https://github.com/favicon.svg');
    await settle();
    expect(fetcher.asked).toEqual(['https://github.com/favicon.svg']);
    expect(icons.icons).toEqual([{ host: 'github.com', iconUrl: png }]);

    const restarted: SiteIcons = new SiteIcons(new SiteIconStore(database, defaultProfileId), fetcher, logger);
    await restarted.load();
    expect(restarted.icons).toEqual([{ host: 'github.com', iconUrl: png }]);
  });

  it('fetches a bookmarked site’s own icon once, and only over HTTPS', async (): Promise<void> => {
    fetcher.answers.set('https://www.bbc.co.uk/favicon.ico', png);
    icons.fillFor(['https://www.bbc.co.uk/news', 'http://plain.example/', 'https://gone.example/']);
    await settle();
    icons.fillFor(['https://www.bbc.co.uk/sport', 'https://gone.example/']);
    await settle();
    expect(fetcher.asked).toEqual(['https://www.bbc.co.uk/favicon.ico', 'https://gone.example/favicon.ico']);
    expect(icons.icons).toEqual([{ host: 'www.bbc.co.uk', iconUrl: png }]);
  });

  it('tells listeners each time it keeps an icon', async (): Promise<void> => {
    const told: Array<number> = [];
    icons.onChanged((all: ReadonlyArray<unknown>): void => {
      told.push(all.length);
    });
    icons.seen('https://example.com/', png);
    await settle();
    expect(told).toEqual([1]);
    expect(fetcher.asked).toEqual([]);
  });

  it('refuses anything that is not an image', async (): Promise<void> => {
    icons.seen('https://example.com/', 'data:text/html;base64,PHNjcmlwdD4=');
    await settle();
    expect(icons.icons).toEqual([]);
  });
});
