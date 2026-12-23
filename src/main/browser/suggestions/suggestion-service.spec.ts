import { defaultProfileId } from '@shared/browser/profiles/default-profile-id';
import { defaultSearchSettings } from '@shared/browser/default-search-settings';
import { SearchEngine } from '@shared/browser/search-engine';
import type { SearchSettings } from '@shared/browser/search-settings';
import type { Suggestion } from '@shared/popups/suggestion';
import { beforeEach, describe, expect, it } from 'vitest';

import { InProcessDatabase } from '../../storage/in-process-database';
import { Migrator } from '../../storage/migrator';
import { BookmarkStore } from '../bookmarks/bookmark-store';
import { HistoryStore } from '../history/history-store';
import { browserMigrations } from '../storage/browser-migrations';
import { SearchSuggestionSource } from './search-suggestion-source';
import { SuggestionService } from './suggestion-service';

class RecordingSource extends SearchSuggestionSource {
  public readonly asked: Array<string> = [];

  public async suggest(text: string): Promise<ReadonlyArray<string>> {
    this.asked.push(text);
    return Promise.resolve([`${text} weather`]);
  }
}

describe('SuggestionService', (): void => {
  let database: InProcessDatabase;
  let source: RecordingSource;
  let settings: SearchSettings;
  let service: SuggestionService;

  beforeEach(async (): Promise<void> => {
    database = new InProcessDatabase();
    await new Migrator(database, browserMigrations).migrate();
    const bookmarks: BookmarkStore = new BookmarkStore(database, defaultProfileId);
    await bookmarks.load();
    source = new RecordingSource();
    settings = defaultSearchSettings;
    service = new SuggestionService(
      new HistoryStore(database, defaultProfileId),
      bookmarks,
      source,
      (): SearchSettings => settings,
    );
  });

  it('asks the search engine, and searches with the engine chosen', async (): Promise<void> => {
    settings = { ...defaultSearchSettings, engine: SearchEngine.Ecosia };
    const suggestions: ReadonlyArray<Suggestion> = await service.suggest('london', false);
    expect(source.asked).toEqual(['london']);
    expect(suggestions.map((suggestion: Suggestion): string => suggestion.url)).toContain(
      'https://www.ecosia.org/search?q=london%20weather',
    );
  });

  it('sends nothing typed anywhere with suggestions off, or from a private window', async (): Promise<void> => {
    settings = { ...defaultSearchSettings, suggestionsEnabled: false };
    await service.suggest('london', false);
    settings = defaultSearchSettings;
    await service.suggest('paris', true);
    expect(source.asked).toEqual([]);
  });
});
